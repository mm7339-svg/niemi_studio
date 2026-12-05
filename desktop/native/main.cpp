#include <juce_audio_processors/juce_audio_processors.h>
#include <juce_gui_basics/juce_gui_basics.h>
#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
#include <iostream>
#include <map>
#include <mutex>
#include <stdexcept>
#include <thread>

#if JUCE_MAC
namespace juce { void initialiseNSApplication(); }
void startMacTyping();
void stopMacTyping();
bool macTypingKeyDown(char key);
#endif

namespace {
constexpr int defaultBlockSize = 512;
constexpr std::size_t stateLimit = 8 * 1024 * 1024;

juce::var object(std::initializer_list<std::pair<const char*, juce::var>> values)
{
    auto result = std::make_unique<juce::DynamicObject>();
    for (const auto& [key, value] : values)
        result->setProperty(key, value);
    return juce::var(result.release());
}

juce::MemoryBlock decode(const juce::String& input)
{
    juce::MemoryOutputStream stream;
    if (!juce::Base64::convertFromBase64(stream, input))
        throw std::runtime_error("Invalid plugin data");
    return stream.getMemoryBlock();
}

void writeLine(const char* prefix, const juce::var& value)
{
    static std::mutex outputMutex;
    const std::scoped_lock lock(outputMutex);
    std::cout << prefix << juce::JSON::toString(value, true).toStdString() << '\n' << std::flush;
}

class EditorContent final : public juce::Component
{
public:
    explicit EditorContent(juce::AudioProcessorEditor* pluginEditor) : editor(pluginEditor)
    {
        addAndMakeVisible(*editor);
        addAndMakeVisible(typing);
        typing.setToggleState(true, juce::dontSendNotification);
        setSize(std::max(190, editor->getWidth()), editor->getHeight() + 28);
    }

    void resized() override
    {
        auto area = getLocalBounds();
        typing.setBounds(area.removeFromTop(28).reduced(8, 0));
        editor->setBounds(area);
    }

    std::unique_ptr<juce::AudioProcessorEditor> editor;
    juce::ToggleButton typing { "Keyboard plays instrument" };
};

class EditorWindow final : public juce::DocumentWindow, private juce::Timer
{
public:
    EditorWindow(juce::AudioPluginInstance& plugin, juce::String key, bool instrument)
        : DocumentWindow(plugin.getName(), juce::Colours::darkgrey, closeButton),
          instance(std::move(key))
    {
        setUsingNativeTitleBar(true);
        auto* editor = plugin.createEditorIfNeeded();
        if (editor == nullptr)
            editor = new juce::GenericAudioProcessorEditor(plugin);
        const bool resizable = editor->isResizable();
        if (instrument) {
            content = new EditorContent(editor);
            setContentOwned(content, true);
            startTimerHz(90);
        } else {
            setContentOwned(editor, true);
        }
        setResizable(resizable, false);
        centreWithSize(getWidth(), getHeight());
    }

    ~EditorWindow() override { stopTimer(); releaseKeys(); }
    void closeButtonPressed() override { releaseKeys(); setVisible(false); }

private:
    static constexpr std::array<char, 20> padKeys {
        'Q','2','W','3','E','R','5','T','6','Y','7','U','I','9','O','0','P','`','1',' '
    };
    void send(std::size_t index, bool pressed)
    {
        writeLine("NIEMI_KEY ", object({{"instance", instance},
            {"key", juce::String::charToString(static_cast<juce::juce_wchar>(padKeys[index]))}, {"down", pressed}}));
    }
    void releaseKeys()
    {
        for (std::size_t i = 0; i < held.size(); ++i) {
            if (held[i]) send(i, false);
            held[i] = false;
        }
    }
    void timerCallback() override
    {
        const auto mods = juce::ModifierKeys::getCurrentModifiersRealtime();
        if (!isVisible() || !isActiveWindow()
            || mods.isCtrlDown() || mods.isCommandDown() || mods.isAltDown()) {
            releaseKeys();
            return;
        }
        for (std::size_t i = 0; i < held.size(); ++i) {
           #if JUCE_MAC
            const bool pressed = macTypingKeyDown(padKeys[i]);
           #else
            const bool pressed = juce::KeyPress::isKeyCurrentlyDown(padKeys[i]);
           #endif
            const bool transport = padKeys[i] == ' ';
            const bool down = pressed && (transport || content->typing.getToggleState());
            if (down != held[i]) send(i, down);
            held[i] = down;
        }
    }
    const juce::String instance;
    EditorContent* content = nullptr;
    std::array<bool, padKeys.size()> held {};
};

class Host
{
public:
    Host() { formats.addDefaultFormats(); }

    juce::var run(const juce::String& command, const juce::var& args)
    {
        if (command == "formats") {
            juce::Array<juce::var> supported;
            for (auto* format : formats.getFormats())
                supported.add(format->getName());
            return supported;
        }

        if (command == "scan")
            return scan(true, args.getProperty("folders", {}));

        const auto key = args.getProperty("instance", {}).toString();
        if (key.isEmpty() || key.length() > 100)
            throw std::runtime_error("Missing plugin instance ID");

        if (command == "open")
            return open(key, args);

        const std::scoped_lock lock(instancesMutex);
        auto found = instances.find(key);
        if (command == "close") {
            if (found != instances.end())
                instances.erase(found);
            return true;
        }
        if (found == instances.end())
            throw std::runtime_error("Plugin instance is unavailable");

        auto& entry = found->second;
        if (command == "programs") {
            juce::Array<juce::var> items;
            const int count = std::clamp(entry.plugin->getNumPrograms(), 0, 4096);
            for (int i = 0; i < count; ++i) {
                auto name = entry.plugin->getProgramName(i);
                if (name.isEmpty())
                    name = "Preset " + juce::String(i + 1);
                items.add(object({{"index", i}, {"name", name}}));
            }
            return object({{"current", entry.plugin->getCurrentProgram()}, {"items", items}});
        }
        if (command == "setProgram") {
            const int program = static_cast<int>(args.getProperty("program", -1));
            if (program < 0 || program >= entry.plugin->getNumPrograms() || program >= 4096)
                throw std::runtime_error("Invalid plug-in preset");
            entry.plugin->setCurrentProgram(program);
            juce::MemoryBlock state;
            entry.plugin->getStateInformation(state);
            if (state.getSize() > stateLimit)
                throw std::runtime_error("Plug-in preset state exceeds 8 MiB");
            return juce::Base64::toBase64(state.getData(), state.getSize());
        }
        if (command == "state") {
            juce::MemoryBlock state;
            entry.plugin->getStateInformation(state);
            if (state.getSize() > stateLimit)
                throw std::runtime_error("Plugin state exceeds 8 MiB");
            return object({{"data", juce::Base64::toBase64(state.getData(), state.getSize())},
                           {"editorOpen", entry.editor != nullptr && entry.editor->isVisible()}});
        }
        if (command == "editor") {
            if (entry.editor == nullptr)
                entry.editor = std::make_unique<EditorWindow>(*entry.plugin, key, entry.instrument);
           #if JUCE_MAC
            juce::Process::makeForegroundProcess();
           #endif
            entry.editor->setVisible(true);
            entry.editor->toFront(true);
            return true;
        }
        if (command == "process") {
            const int blockSize = entry.blockSize;
            const auto input = decode(args.getProperty("audio", {}).toString());
            if (input.getSize() != sizeof(float) * 2 * blockSize)
                throw std::runtime_error("Invalid stereo audio block");
            juce::AudioBuffer<float> buffer(2, blockSize);
            for (int channel = 0; channel < 2; ++channel)
                std::memcpy(buffer.getWritePointer(channel),
                            static_cast<const char*>(input.getData()) + channel * blockSize * sizeof(float),
                            blockSize * sizeof(float));
            juce::MidiBuffer midi;
            const auto events = args.getProperty("midi", {});
            if (const auto* list = events.getArray()) {
                if (list->size() > 1024)
                    throw std::runtime_error("Too many MIDI events");
                for (const auto& event : *list) {
                    const auto* row = event.getArray();
                    if (row == nullptr || row->size() != 4)
                        continue;
                    const int frame = static_cast<int>((*row)[0]);
                    const int status = static_cast<int>((*row)[1]);
                    const int data1 = static_cast<int>((*row)[2]);
                    const int data2 = static_cast<int>((*row)[3]);
                    if (frame < 0 || frame >= blockSize || status < 0x80 || status > 0xef
                        || data1 < 0 || data1 > 127 || data2 < 0 || data2 > 127)
                        continue;
                    const int type = status & 0xf0;
                    const auto message = type == 0xc0 || type == 0xd0
                        ? juce::MidiMessage(status, data1) : juce::MidiMessage(status, data1, data2);
                    midi.addEvent(message, frame);
                }
            }
            entry.plugin->processBlock(buffer, midi);
            juce::MemoryOutputStream output;
            for (int channel = 0; channel < 2; ++channel)
                output.write(buffer.getReadPointer(channel), blockSize * sizeof(float));
            return juce::Base64::toBase64(output.getData(), output.getDataSize());
        }
        throw std::runtime_error("Unknown command");
    }

private:
    struct Entry {
        bool instrument = false;
        int blockSize = defaultBlockSize;
        std::unique_ptr<juce::AudioPluginInstance> plugin;
        std::unique_ptr<EditorWindow> editor;
        ~Entry() {
            editor.reset();
            if (plugin != nullptr)
                plugin->releaseResources();
        }
    };

    juce::var scan(bool rescan, const juce::var& folders)
    {
        juce::StringArray requestedFolders;
        if (const auto* list = folders.getArray())
            for (const auto& folder : *list)
                requestedFolders.add(folder.toString());
        if (rescan || !scanned || requestedFolders != lastScanFolders) {
            catalogue.clear();
            for (auto* format : formats.getFormats()) {
                auto locations = format->getDefaultLocationsToSearch();
                if (format->getName() == "VST3") {
                    for (const auto& folder : requestedFolders)
                        locations.addIfNotAlreadyThere(juce::File(folder));
                }
                const auto candidates = format->searchPathsForPlugins(locations, true, false);
                for (const auto& candidate : candidates) {
                    juce::OwnedArray<juce::PluginDescription> descriptions;
                    format->findAllTypesForFile(descriptions, candidate);
                    for (auto* description : descriptions) {
                        if ((description->isInstrument || description->numInputChannels > 0)
                            && description->numOutputChannels > 0)
                            catalogue[description->createIdentifierString()] = *description;
                    }
                }
            }
            lastScanFolders = requestedFolders;
            scanned = true;
        }
        juce::Array<juce::var> result;
        for (const auto& [id, description] : catalogue)
            result.add(object({{"id", id}, {"name", description.name}, {"format", description.pluginFormatName},
                               {"instrument", description.isInstrument}}));
        return result;
    }

    juce::var open(const juce::String& key, const juce::var& args)
    {
        const auto id = args.getProperty("plugin", {}).toString();
        const auto rate = static_cast<double>(args.getProperty("rate", 48000));
        const auto blockSize = static_cast<int>(args.getProperty("blockSize", defaultBlockSize));
        if (blockSize != 64 && blockSize != 128 && blockSize != 256 && blockSize != 512)
            throw std::runtime_error("Unsupported plug-in block size");
        if (!std::isfinite(rate) || rate < 8000 || rate > 192000)
            throw std::runtime_error("Unsupported sample rate");
        scan(false, args.getProperty("folders", {}));
        const auto description = catalogue.find(id);
        if (description == catalogue.end())
            throw std::runtime_error("Plugin is not installed");
        juce::String error;
        auto plugin = formats.createPluginInstance(description->second, rate, blockSize, error);
        if (plugin == nullptr)
            throw std::runtime_error(error.isNotEmpty() ? error.toStdString() : "Unable to load plugin");

        const bool instrument = static_cast<bool>(args.getProperty("instrument", false));
        if (instrument != description->second.isInstrument || (instrument && !plugin->acceptsMidi()))
            throw std::runtime_error("Plugin does not support the requested instrument or effect mode");
        auto layout = plugin->getBusesLayout();
        for (int i = 0; i < layout.inputBuses.size(); ++i)
            layout.inputBuses.set(i, !instrument && i == 0 ? juce::AudioChannelSet::stereo() : juce::AudioChannelSet::disabled());
        for (int i = 0; i < layout.outputBuses.size(); ++i)
            layout.outputBuses.set(i, i == 0 ? juce::AudioChannelSet::stereo() : juce::AudioChannelSet::disabled());
        if (!plugin->setBusesLayout(layout) || plugin->getTotalNumInputChannels() != (instrument ? 0 : 2)
            || plugin->getTotalNumOutputChannels() != 2)
            throw std::runtime_error("This plugin does not support the required stereo layout");

        const auto state = args.getProperty("state", {}).toString();
        if (state.isNotEmpty()) {
            const auto bytes = decode(state);
            if (bytes.getSize() > stateLimit)
                throw std::runtime_error("Plugin state exceeds 8 MiB");
            plugin->setStateInformation(bytes.getData(), static_cast<int>(bytes.getSize()));
        }
        plugin->setRateAndBufferSizeDetails(rate, blockSize);
        plugin->prepareToPlay(rate, blockSize);
        const int latency = plugin->getLatencySamples();
        const std::scoped_lock lock(instancesMutex);
        instances.erase(key);
        auto& entry = instances.try_emplace(key).first->second;
        entry.instrument = instrument;
        entry.blockSize = blockSize;
        entry.plugin = std::move(plugin);
        return object({{"latency", latency}, {"blockSize", blockSize}});
    }

    juce::AudioPluginFormatManager formats;
    std::map<juce::String, juce::PluginDescription> catalogue;
    juce::StringArray lastScanFolders;
    bool scanned = false;
    std::mutex instancesMutex;
    std::map<juce::String, Entry> instances;
};

void respond(Host& host, const juce::var& message)
{
    const auto id = message.getProperty("id", {});
    juce::var reply;
    try {
        reply = object({{"id", id}, {"value", host.run(message.getProperty("command", {}).toString(),
                                                       message.getProperty("args", {}))}});
    } catch (const std::exception& error) {
        reply = object({{"id", id}, {"error", juce::String(error.what())}});
    }
    writeLine("NIEMI ", reply);
}
} // namespace

int main()
{
   #if JUCE_MAC
    // A console entry point does not perform JUCEApplicationBase's Cocoa initialization.
    juce::initialiseNSApplication();
   #endif
    juce::ScopedJuceInitialiser_GUI initialise;
   #if JUCE_MAC
    startMacTyping();
   #endif
    auto* messages = juce::MessageManager::getInstance();
    Host host;
    std::thread reader([&] {
        std::string line;
        while (std::getline(std::cin, line)) {
            if (line.size() > 12 * 1024 * 1024)
                continue;
            const auto message = juce::JSON::parse(juce::String::fromUTF8(line.data(), static_cast<int>(line.size())));
            if (message.getProperty("command", {}).toString() == "process")
                respond(host, message);
            else
                juce::MessageManager::callAsync([&host, message] { respond(host, message); });
        }
        juce::MessageManager::callAsync([messages] { messages->stopDispatchLoop(); });
    });
    messages->runDispatchLoop();
    reader.join();
   #if JUCE_MAC
    stopMacTyping();
   #endif
    return 0;
}
