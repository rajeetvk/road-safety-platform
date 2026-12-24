// Run on a computer:
//   g++ -std=c++17 -Wall -Wextra -o rules_test test/proximity_rules_test.cpp && ./rules_test
#include "../proximity_rules.h"

#include <cmath>
#include <cstdio>
#include <cstdlib>

static void check(bool condition, const char *description) {
    std::printf("%s %s\n", condition ? "ok  " : "FAIL", description);
    if (!condition) std::exit(1);
}

int main() {
    check(classifySideClearance(0.50f) == Severity::Critical, "0.50 m is critical");
    check(classifySideClearance(0.51f) == Severity::Warning, "0.51 m is a warning");
    check(classifySideClearance(1.01f) == Severity::None, "1.01 m is safe");

    check(std::fabs(echoToMeters(5831, 4.0f) - 1.0f) < 0.01f, "5831 microseconds is 1 m");
    check(echoToMeters(0, 4.0f) == 4.0f, "no echo means nothing in range");

    SideMonitor side;
    check(side.update(0.9f, 0) == Severity::Warning, "reports an approaching object");
    check(side.update(0.8f, 60) == Severity::None, "does not report every reading");
    check(side.update(0.4f, 120) == Severity::Critical, "reports when it gets worse");
    check(side.update(0.4f, 5119) == Severity::None, "waits before it repeats");
    check(side.update(0.4f, 5120) == Severity::Critical, "repeats while the object stays close");
    check(side.update(3.0f, 5180) == Severity::None, "a clear side is not reported");
    check(side.current() == Severity::None, "a clear side stops the buzzer");

    SideMonitor flicker;
    flicker.update(0.99f, 0);
    flicker.update(1.01f, 60);
    check(flicker.update(0.99f, 120) == Severity::None, "stays quiet around the limit");

    SideMonitor longRunning;
    longRunning.update(0.4f, static_cast<unsigned long>(-1000));
    check(longRunning.update(0.4f, 3999) == Severity::None, "waits when millis() restarts");
    check(longRunning.update(0.4f, 4000) == Severity::Critical, "repeats when millis() restarts");
    return 0;
}
