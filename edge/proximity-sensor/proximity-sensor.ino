// Side collision sensor for an ESP32 with two HC-SR04 ultrasonic sensors.
//
// The buzzer is driven directly by the measurement loop. Wi-Fi and MQTT run in
// a separate task, so a slow network can never delay a warning to the driver.
//
// Library needed: PubSubClient by Nick O'Leary.
// The HC-SR04 echo pin outputs 5 V. Use a voltage divider: the ESP32 takes 3.3 V.

#include <PubSubClient.h>
#include <WiFi.h>
#include <sys/time.h>

#include "config.h"
#include "proximity_rules.h"

constexpr uint8_t BUZZER_PIN = 25;
constexpr float MAX_RANGE_M = 4.0f;
constexpr unsigned long ECHO_TIMEOUT_US = 25000;
constexpr unsigned long MEASURE_INTERVAL_MS = 60;

struct Side {
    const char *name;
    uint8_t triggerPin;
    uint8_t echoPin;
    SideMonitor monitor;
};

struct HazardEvent {
    const char *side;
    Severity severity;
    float distanceM;
    unsigned long measuredAtMs;
};

Side sides[] = {{"LEFT", 18, 19, {}}, {"RIGHT", 22, 23, {}}};
QueueHandle_t hazardQueue;

float measureMeters(const Side &side) {
    digitalWrite(side.triggerPin, LOW);
    delayMicroseconds(2);
    digitalWrite(side.triggerPin, HIGH);
    delayMicroseconds(10);
    digitalWrite(side.triggerPin, LOW);
    return echoToMeters(pulseIn(side.echoPin, HIGH, ECHO_TIMEOUT_US), MAX_RANGE_M);
}

// Random UUID (version 4). The backend uses it to ignore repeated messages.
void writeUuid(char *out, size_t size) {
    const unsigned a = esp_random(), b = esp_random(), c = esp_random(), d = esp_random();
    snprintf(out, size, "%08x-%04x-4%03x-%04x-%04x%08x", a, b >> 16, b & 0xfff,
             0x8000 | (c >> 16 & 0x3fff), c & 0xffff, d);
}

// Builds the message defined by hazardReportSchema in packages/contracts.
void publishHazard(PubSubClient &mqtt, const HazardEvent &event) {
    char id[37];
    writeUuid(id, sizeof(id));

    timeval now;
    gettimeofday(&now, nullptr);
    const int64_t nowMs = static_cast<int64_t>(now.tv_sec) * 1000 + now.tv_usec / 1000;
    const int64_t detectedAtMs = nowMs - (millis() - event.measuredAtMs);
    const time_t seconds = detectedAtMs / 1000;

    char time[21];
    tm utc;
    gmtime_r(&seconds, &utc);
    strftime(time, sizeof(time), "%Y-%m-%dT%H:%M:%S", &utc);

    char message[256];
    snprintf(message, sizeof(message),
             "{\"id\":\"%s\",\"side\":\"%s\",\"severity\":\"%s\",\"source\":\"PROXIMITY_SENSOR\","
             "\"distanceM\":%.2f,\"detectedAt\":\"%s.%03ldZ\"}",
             id, event.side, event.severity == Severity::Critical ? "CRITICAL" : "WARNING",
             event.distanceM, time, static_cast<long>(detectedAtMs % 1000));
    mqtt.publish("vehicles/" VEHICLE_ID "/hazards", message);
}

// False until the internet time has arrived. Before that, the year is 1970.
bool isClockSet() { return time(nullptr) > 1700000000; }

void networkTask(void *) {
    WiFiClient network;
    PubSubClient mqtt(network);
    mqtt.setServer(MQTT_HOST, MQTT_PORT);
    mqtt.setBufferSize(512);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    configTime(0, 0, "pool.ntp.org");

    for (;;) {
        if (WiFi.status() != WL_CONNECTED || !isClockSet() ||
            (!mqtt.connected() &&
             !mqtt.connect("proximity-" VEHICLE_ID, MQTT_USERNAME, MQTT_PASSWORD))) {
            vTaskDelay(pdMS_TO_TICKS(1000));
            continue;
        }
        mqtt.loop();
        HazardEvent event;
        if (xQueueReceive(hazardQueue, &event, pdMS_TO_TICKS(50)) == pdTRUE) {
            publishHazard(mqtt, event);
        }
    }
}

void setup() {
    pinMode(BUZZER_PIN, OUTPUT);
    for (const Side &side : sides) {
        pinMode(side.triggerPin, OUTPUT);
        pinMode(side.echoPin, INPUT);
    }
    hazardQueue = xQueueCreate(16, sizeof(HazardEvent));
    // The measurement loop runs on core 1, so the network gets core 0.
    xTaskCreatePinnedToCore(networkTask, "network", 8192, nullptr, 1, nullptr, 0);
}

// Looks at both sides, so a clear left side does not interrupt a warning on the right.
bool isAnySideCritical() {
    for (const Side &side : sides) {
        if (side.monitor.current() == Severity::Critical) return true;
    }
    return false;
}

void loop() {
    for (Side &side : sides) {
        const float distanceM = measureMeters(side);
        const unsigned long nowMs = millis();
        const Severity toReport = side.monitor.update(distanceM, nowMs);
        digitalWrite(BUZZER_PIN, isAnySideCritical() ? HIGH : LOW);

        if (toReport != Severity::None) {
            const HazardEvent event{side.name, toReport, distanceM, nowMs};
            // Never wait: when the queue is full, the buzzer still works.
            xQueueSend(hazardQueue, &event, 0);
        }
    }
    delay(MEASURE_INTERVAL_MS);
}
