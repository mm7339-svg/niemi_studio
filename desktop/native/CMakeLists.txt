cmake_minimum_required(VERSION 3.22)
project(NiemiPluginHost VERSION 1.2.0 LANGUAGES C CXX)
include(FetchContent)
FetchContent_Declare(JUCE
  GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
  GIT_TAG 8.0.8
  GIT_SHALLOW TRUE)
FetchContent_MakeAvailable(JUCE)
add_executable(NiemiPluginHost main.cpp)
target_compile_features(NiemiPluginHost PRIVATE cxx_std_20)
target_compile_definitions(NiemiPluginHost PRIVATE
  JUCE_PLUGINHOST_VST3=1
  JUCE_PLUGINHOST_AU=$<BOOL:${APPLE}>
  JUCE_WEB_BROWSER=0
  JUCE_USE_CURL=0
  JUCE_MODAL_LOOPS_PERMITTED=1)
target_link_libraries(NiemiPluginHost PRIVATE juce::juce_audio_processors juce::juce_gui_basics)
if(APPLE)
  enable_language(OBJCXX)
  target_sources(NiemiPluginHost PRIVATE mac-typing.mm)
  find_library(CORE_AUDIO_KIT CoreAudioKit REQUIRED)
  target_link_libraries(NiemiPluginHost PRIVATE "${CORE_AUDIO_KIT}")
endif()
