import Cocoa
import WebKit

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    var window: NSWindow!
    var view: WKWebView!
    let smoke = CommandLine.arguments.contains("--smoke-test")
    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let item = menu.addItem(withTitle: "Vesper Relay", action: nil, keyEquivalent: "")
        let sub = NSMenu()
        sub.addItem(withTitle: "About Vesper Relay", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        sub.addItem(.separator())
        sub.addItem(withTitle: "Hide Vesper Relay", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        sub.addItem(withTitle: "Quit Vesper Relay", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        item.submenu = sub
        let windowItem = menu.addItem(withTitle:"Window", action:nil, keyEquivalent:"")
        let wMenu = NSMenu(title:"Window")
        wMenu.addItem(withTitle:"Minimize",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        wMenu.addItem(withTitle:"Close",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        let full = wMenu.addItem(withTitle:"Toggle Full Screen",action:#selector(NSWindow.toggleFullScreen(_:)),keyEquivalent:"f")
        full.keyEquivalentModifierMask = [.command, .control]
        windowItem.submenu = wMenu
        NSApp.mainMenu = menu
        let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width:1440, height:900)
        let width = min(1512,screen.width*0.92,(screen.height-56)*1.68)
        let frame = NSRect(x:0,y:0,width:width,height:width/1.68)
        window = NSWindow(contentRect:frame,styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title="Vesper Relay"
        window.appearance = NSAppearance(named:.darkAqua)
        window.contentMinSize = NSSize(width:840,height:525)
        window.backgroundColor = NSColor(calibratedRed:0.02,green:0.08,blue:0.1,alpha:1)
        window.collectionBehavior.insert(.fullScreenPrimary)
        window.isReleasedWhenClosed=false
        window.center()
        let conf = WKWebViewConfiguration()
        conf.userContentController.add(self,name:"fullscreen")
        conf.mediaTypesRequiringUserActionForPlayback = []
        view = WKWebView(frame:frame,configuration:conf)
        view.navigationDelegate=self
        view.uiDelegate=self
        view.allowsBackForwardNavigationGestures=false
        window.contentView=view
        if !smoke {
            window.makeKeyAndOrderFront(nil)
            window.makeFirstResponder(view)
            NSApp.activate(ignoringOtherApps:true)
        }
        guard let html = Bundle.main.url(forResource:"index",withExtension:"html") else {exit(1)}
        view.loadFileURL(html,allowingReadAccessTo:html)
        if smoke {
            DispatchQueue.main.asyncAfter(deadline:.now()+30) {exit(7)}
        }
    }
    func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage){
        if message.name=="fullscreen" {window.toggleFullScreen(nil)}
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard frame.isMainFrame, webView.url?.isFileURL == true else { completionHandler(nil); return }
        let panel = NSOpenPanel()
        panel.canChooseDirectories = true
        panel.canChooseFiles = false
        panel.allowsMultipleSelection = false
        panel.beginSheetModal(for: window) { response in
            completionHandler(response == .OK ? panel.urls : nil)
        }
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        guard smoke else{return}
        // No game save or preferences are written in the headless test.
        let js = """
        (()=>{const ready=$('coast').naturalWidth>0&&!!document.querySelector('.brand');
        spawn(newState());state='play';redrawUI();step(1/120);drawWorld();
        return [ready,world.p.hp,pack.pages.length,Object.keys(pack.files).length,canvas.width,devicePixelRatio].join(',')})()
        """
        webView.evaluateJavaScript(js){value,error in
            if let problem=error {print(problem);exit(3)}
            print(value ?? "missing response")
            exit((value as? String)?.hasPrefix("true,8,")==true ? 0:4)
        }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
}
let delegate = App()
let app = NSApplication.shared
app.setActivationPolicy(delegate.smoke ? .accessory : .regular)
app.delegate=delegate
app.run()
