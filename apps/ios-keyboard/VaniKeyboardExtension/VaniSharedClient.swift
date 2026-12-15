import Foundation

public struct VaniTransformResponse: Decodable {
    public struct Option: Decodable {
        public let label: String
        public let text: String
        public let reassurance_note: String?
    }
    public let detected_language: String
    public let target_language: String
    public let primary: Option
    public let alternatives: [Option]
}

public final class VaniSharedClient {
    public static let appGroupSuite = "group.com.vani.companion"
    private let baseURL = URL(string: "https://vani-ai-companion.vercel.app")!

    public init() {}

    public func syncedPreferences() -> (thinking: String, output: String, style: String) {
        let defaults = UserDefaults(suiteName: Self.appGroupSuite)
        return (
            thinking: defaults?.string(forKey: "thinking_language") ?? "hi-Latn",
            output: defaults?.string(forKey: "default_output_language") ?? "en-IN",
            style: defaults?.string(forKey: "tone_preference") ?? "balanced"
        )
    }

    public func transform(
        text: String,
        action: String = "say_it_better",
        outcome: String = "more_polite",
        context: String = "colleague",
        completion: @escaping (Result<VaniTransformResponse, Error>) -> Void
    ) {
        var req = URLRequest(url: baseURL.appendingPathComponent("/v1/transform"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        let prefs = syncedPreferences()
        if let token = UserDefaults(suiteName: Self.appGroupSuite)?.string(forKey: "auth_token") {
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        let body: [String: Any] = [
            "text": text,
            "action": action,
            "outcome": outcome,
            "context": context,
            "thinking_language": prefs.thinking,
            "target_language": prefs.output,
            "style_preference": prefs.style,
            "client_platform": "ios_keyboard"
        ]
        req.httpBody = try? JSONSerialization.data(withJSONObject: body)

        URLSession.shared.dataTask(with: req) { data, _, err in
            if let err = err {
                DispatchQueue.main.async { completion(.failure(err)) }
                return
            }
            guard let data = data,
                  let decoded = try? JSONDecoder().decode(VaniTransformResponse.self, from: data) else {
                return
            }
            DispatchQueue.main.async { completion(.success(decoded)) }
        }.resume()
    }
}
