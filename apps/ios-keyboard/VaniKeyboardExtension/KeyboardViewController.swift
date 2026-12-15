import UIKit

/// Custom iOS Keyboard Extension respecting Apple hasFullAccess & secure text guards.
final class KeyboardViewController: UIInputViewController {

    private let client = VaniSharedClient()
    private let previewLabel = UILabel()
    private let insertButton = UIButton(type: .system)
    private let toolbar = UIStackView()
    private var pendingReplacement: (original: String, suggested: String)?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.98, green: 0.96, blue: 0.93, alpha: 1.0)
        setupToolbar()
    }

    override func textDidChange(_ textInput: UITextInput?) {
        super.textDidChange(textInput)
        let isSecure = textDocumentProxy.isSecureTextEntry == true
        toolbar.isHidden = isSecure
        if isSecure {
            previewLabel.text = "Password field protected."
            insertButton.isEnabled = false
        }
    }

    private func setupToolbar() {
        toolbar.axis = .horizontal
        toolbar.spacing = 8

        let sayBetterBtn = UIButton(type: .system)
        sayBetterBtn.setTitle("Say It Better", for: .normal)
        sayBetterBtn.addTarget(self, action: #selector(handleSayItBetter), for: .touchUpInside)

        let translateBtn = UIButton(type: .system)
        translateBtn.setTitle("Translate", for: .normal)
        translateBtn.addTarget(self, action: #selector(handleTranslate), for: .touchUpInside)

        insertButton.setTitle("Insert", for: .normal)
        insertButton.isEnabled = false
        insertButton.addTarget(self, action: #selector(handleInsert), for: .touchUpInside)

        toolbar.addArrangedSubview(sayBetterBtn)
        toolbar.addArrangedSubview(translateBtn)
        toolbar.addArrangedSubview(insertButton)

        previewLabel.numberOfLines = 2
        previewLabel.font = .systemFont(ofSize: 13)
        previewLabel.text = hasFullAccess
            ? "Ready: type and tap Say It Better"
            : "Enable Allow Full Access for AI suggestions (offline keys active)"

        let container = UIStackView(arrangedSubviews: [toolbar, previewLabel])
        container.axis = .vertical
        container.spacing = 6
        container.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(container)
        NSLayoutConstraint.activate([
            container.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 12),
            container.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -12),
            container.topAnchor.constraint(equalTo: view.topAnchor, constant: 8)
        ])
    }

    @objc private func handleSayItBetter() { trigger("say_it_better") }
    @objc private func handleTranslate() { trigger("translate") }

    private func trigger(_ action: String) {
        guard hasFullAccess, textDocumentProxy.isSecureTextEntry != true else { return }
        let draft = (textDocumentProxy.documentContextBeforeInput ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard !draft.isEmpty else { return }
        previewLabel.text = "Refining…"
        client.transform(text: draft, action: action) { [weak self] result in
            if case .success(let res) = result {
                self?.pendingReplacement = (draft, res.primary.text)
                self?.previewLabel.text = res.primary.text
                self?.insertButton.isEnabled = true
            }
        }
    }

    @objc private func handleInsert() {
        guard let item = pendingReplacement else { return }
        for _ in item.original {
            textDocumentProxy.deleteBackward()
        }
        textDocumentProxy.insertText(item.suggested)
        insertButton.isEnabled = false
    }
}
