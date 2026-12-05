#import <AppKit/AppKit.h>
#import <Carbon/Carbon.h>
#include <array>

namespace {
struct Key {
    char letter;
    unsigned short physical;
    bool pressed = false;
};

std::array<Key, 20> keys {{
    {'Q', kVK_ANSI_Q}, {'2', kVK_ANSI_2}, {'W', kVK_ANSI_W}, {'3', kVK_ANSI_3},
    {'E', kVK_ANSI_E}, {'R', kVK_ANSI_R}, {'5', kVK_ANSI_5}, {'T', kVK_ANSI_T},
    {'6', kVK_ANSI_6}, {'Y', kVK_ANSI_Y}, {'7', kVK_ANSI_7}, {'U', kVK_ANSI_U},
    {'I', kVK_ANSI_I}, {'9', kVK_ANSI_9}, {'O', kVK_ANSI_O}, {'0', kVK_ANSI_0},
    {'P', kVK_ANSI_P}, {'`', kVK_ANSI_Grave}, {'1', kVK_ANSI_1}, {' ', kVK_Space}
}};

id monitor;
id deactivate;
}

void startMacTyping()
{
    monitor = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskKeyDown | NSEventMaskKeyUp
        handler:^NSEvent*(NSEvent* event) {
            for (auto& key : keys)
                if (key.physical == event.keyCode)
                    key.pressed = event.type == NSEventTypeKeyDown;
            return event;
        }];
    deactivate = [[NSNotificationCenter defaultCenter]
        addObserverForName:NSApplicationDidResignActiveNotification object:nil queue:nil
        usingBlock:^(NSNotification*) {
           for (auto& key : keys)
               key.pressed = false;
        }];
}

void stopMacTyping()
{
    [NSEvent removeMonitor:monitor];
    [[NSNotificationCenter defaultCenter] removeObserver:deactivate];
}

bool macTypingKeyDown(char letter)
{
    for (const auto& key : keys)
        if (key.letter == letter)
            return key.pressed;
    return false;
}
