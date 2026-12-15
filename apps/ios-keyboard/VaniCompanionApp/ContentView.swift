import SwiftUI

struct ContentView: View {
    @AppStorage("thinking_language", store: UserDefaults(suiteName: VaniSharedClient.appGroupSuite))
    private var thinkingLanguage = "hi-Latn"

    @AppStorage("default_output_language", store: UserDefaults(suiteName: VaniSharedClient.appGroupSuite))
    private var outputLanguage = "en-IN"

    @AppStorage("tone_preference", store: UserDefaults(suiteName: VaniSharedClient.appGroupSuite))
    private var tonePreference = "balanced"

    var body: some View {
        NavigationStack {
            Form {
                Section("Language Identity") {
                    Picker("Thinking Language", selection: $thinkingLanguage) {
                        Text("Hinglish").tag("hi-Latn")
                        Text("Hindi").tag("hi")
                        Text("Marathi").tag("mr")
                        Text("English").tag("en-IN")
                    }
                    Picker("Output Language", selection: $outputLanguage) {
                        Text("Indian English").tag("en-IN")
                        Text("US English").tag("en-US")
                        Text("Hindi").tag("hi")
                    }
                    Picker("Personal Writing Style", selection: $tonePreference) {
                        Text("Balanced").tag("balanced")
                        Text("Concise").tag("concise")
                        Text("Conversational").tag("conversational")
                        Text("Professional").tag("professional")
                    }
                }
                Section("Privacy & Keyboard Access") {
                    Text("Vani only processes text when you tap Say It Better or Translate. Password fields are automatically ignored.")
                        .font(.footnote)
                }
            }
            .navigationTitle("Vani Companion")
        }
    }
}
