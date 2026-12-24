// Decides when an object beside the vehicle is dangerously close.
// Plain C++ without Arduino code, so it can be tested on a computer.
// Keep the limits in sync with packages/safety-core/src/side-proximity.ts.
#pragma once

enum class Severity { None, Warning, Critical };

constexpr float SIDE_WARNING_M = 1.0f;
constexpr float SIDE_CRITICAL_M = 0.5f;
constexpr unsigned long SIDE_REPEAT_MS = 5000;

inline Severity classifySideClearance(float distanceM) {
    if (distanceM <= SIDE_CRITICAL_M) return Severity::Critical;
    if (distanceM <= SIDE_WARNING_M) return Severity::Warning;
    return Severity::None;
}

// Converts the echo time of an ultrasonic sensor to metres.
// Sound travels 343 m/s, and the echo covers the distance twice.
// The sensor reports 0 when nothing is in range.
inline float echoToMeters(unsigned long echoMicros, float maxRangeM) {
    if (echoMicros == 0) return maxRangeM;
    return static_cast<float>(echoMicros) * 0.000343f / 2.0f;
}

// Decides when a danger on one side is reported: at once when it appears or gets
// worse, then at intervals while it lasts. An object that moves around a limit
// therefore does not cause a new message on every reading.
class SideMonitor {
public:
    // Returns the severity to report now, or None.
    Severity update(float distanceM, unsigned long nowMs) {
        current_ = classifySideClearance(distanceM);
        if (current_ == Severity::None) return Severity::None;

        const bool isFirst = reported_ == Severity::None;
        const bool gotWorse = current_ == Severity::Critical && reported_ == Severity::Warning;
        // Unsigned, so this is also right when millis() starts again after 49 days.
        const bool isDue = nowMs - reportedAtMs_ >= SIDE_REPEAT_MS;
        if (!isFirst && !gotWorse && !isDue) return Severity::None;

        reported_ = current_;
        reportedAtMs_ = nowMs;
        return current_;
    }

    Severity current() const { return current_; }

private:
    Severity current_ = Severity::None;
    Severity reported_ = Severity::None;
    unsigned long reportedAtMs_ = 0;
};
