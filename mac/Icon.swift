import AppKit
let destination = URL(fileURLWithPath:CommandLine.arguments[1])
func color(_ n:Int)->NSColor{NSColor(srgbRed:CGFloat(n>>16)/255,green:CGFloat((n>>8)&255)/255,blue:CGFloat(n&255)/255,alpha:1)}
for size in [16,32,128,256,512] {
  for density in 1...2 {
    let width = size*density
    let rep=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:width,pixelsHigh:width,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0)!
    let graphics=NSGraphicsContext(bitmapImageRep:rep)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current=graphics
    graphics.cgContext.scaleBy(x:CGFloat(width)/1024,y:CGFloat(width)/1024)
    let shape=NSBezierPath(roundedRect:NSRect(x:78,y:78,width:868,height:868),xRadius:194,yRadius:194)
    color(0x04151e).setFill();shape.fill();shape.addClip()
    NSGradient(starting:color(0x06131e),ending:color(0x215764))!.draw(in:shape,angle:79)
    let sun=NSBezierPath(ovalIn:NSRect(x:240,y:238,width:544,height:544))
    NSGradient(starting:color(0xf93818),ending:color(0xffce70))!.draw(in:sun,angle:90)
    for j in 0...5 {color(0x0c2730).setFill();NSRect(x:169,y:262+j*37,width:695,height:19-j*3).fill()}
    func path(_ points:[(Int,Int)],_ rgb:Int){
      let p=NSBezierPath()
      for (i,pt) in points.enumerated(){let a=NSPoint(x:pt.0,y:pt.1); if i==0{p.move(to:a)}else{p.line(to:a)}}
      p.close();color(rgb).setFill();p.fill()
    }
    path([(131,679),(360,679),(504,420),(656,679),(900,679),(579,181),(433,181)],0x061923)
    path([(153,704),(342,704),(501,418),(682,704),(874,704),(566,231),(447,231)],0xfff1d4)
    path([(531,736),(476,533),(572,570),(522,460),(650,626),(559,606),(598,736)],0x0b2029)
    NSGraphicsContext.restoreGraphicsState()
    let suffix=density==2 ? "@2x":""
    let name="icon_\(size)x\(size)\(suffix).png"
    try rep.representation(using:.png,properties:[:])!.write(to:destination.appendingPathComponent(name))
  }
}
