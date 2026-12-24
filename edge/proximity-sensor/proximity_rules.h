// Decides when an object beside the vehicle is dangerously close.
// Plain C++ without Arduino code, so it can be tested on a computer.
// Keep the limits in sync with packages/safety-core/src/side-proximity.ts.
#pragma once

enum class Severity { None, Warning, Critical };

constexpr float SIDE_WARNING_M = 1.0f;
constexpr float SIDE_CRITICAL_M = 0.5f;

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

// Reports a side once per danger level instead of on every reading.
class SideMonitor {
public:
    // Returns the severity to report, or None if there is nothing new.
    Severity update(float distanceM) {
        const Severity severity = classifySideClearance(distanceM);
        const bool changed = severity != current_;
        current_ = severity;
        return changed ? severity : Severity::None;
    }

    Severity current() const { return current_; }

private:
    Severity current_ = Severity::None;
};
