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
        if smoke { conf.websiteDataStore = .nonPersistent() }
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
        view.loadFileURL(html,allowingReadAccessTo:html.deletingLastPathComponent())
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
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        guard smoke else{return}
        // No game save or preferences are written in the headless test.
        let js = """
        const art=(await Promise.all([Terrain.ready,Armor.ready,Instruments.ready,ArcadeArt.ready])).flat().every(Boolean);
        const duration=await sound.prepare();
        if(Math.abs(duration-160)>.1)throw Error('Afterlight decode');
        const ready=art&&Terrain.revision===5&&$('coast').naturalWidth>0&&!!document.querySelector('.brand');
        kStart(1);
        const reachable=expedition.room.id===1&&$('expedition').width>=1100&&Object.keys(Atlas).length===130;
        const fight=new Kronox(1,null,188);
        fight.enter(2,KX(163));
        fight.key('2',true);fight.key('2',false);fight.key('attack',true);
        for(let tick=0;tick<1800&&fight.foes.length;tick++){
            fight.update(1/120);
            if(tick%60===0)KPaint.draw(fight)
        }
        if(!fight.run.cleared.includes(2)||fight.run.score!==20)throw Error('First burrow');
        for(const room of [129,130,6,7,8,9,20,21,24,25,26,27,28,29,34,46,48,54,65,71,74,75,108,112,118,126,128]){
            expedition.enter(room,236);
            const seed=expedition.run.seed;
            KPaint.draw(expedition);
            if(expedition.run.seed!==seed)throw Error('Drawing changed game state');
        }
        exitToMenu();
        spawn(newState());state='play';redrawUI();step(1/120);drawWorld();
        for(const level of [1,2,0]){
            spawn({...newState(),level});
            for(const offset of [400,1570,2600,4470,6010,7490,8800,10000]){
                world.cam=offset;drawWorld()
            }
        }
        return [ready&&reachable,world.p.hp,canvas.width,devicePixelRatio,Terrain.revision,duration].join(',')
        """
        webView.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { result in
            switch result {
            case .failure(let error):
                print(error)
                exit(3)
            case .success(let value):
                print(value)
                exit((value as? String)?.hasPrefix("true,8,")==true ? 0:4)
            }
        }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
}
let delegate = App()
let app = NSApplication.shared
app.setActivationPolicy(delegate.smoke ? .accessory : .regular)
app.delegate=delegate
app.run()
