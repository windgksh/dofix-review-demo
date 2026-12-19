import Foundation

enum ReceiptRoute: String {
    case home, receipt, cart

    static func destination(_ link: URL) -> ReceiptRoute {
        guard link.scheme == "dofixsample" else { return .home }
        switch link.host {
        case "receipt": return .home
        case "cart": return .cart
        default: return .home
        }
    }
}
