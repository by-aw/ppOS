from pathlib import Path
import base64
src=Path('work/build-icon')
out=Path('src/os/icons/assets/build')
def image(name,x,y,w,h,extra=''):
 p=src/name
 mime={'.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'}[p.suffix]
 data=base64.b64encode(p.read_bytes()).decode()
 return f'<image x="{x}" y="{y}" width="{w}" height="{h}" href="data:{mime};base64,{data}" {extra}/>'
def svg(name,content):
 (out/name).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="510" height="510" viewBox="0 0 510 510">{content}</svg>\n')
head = '<defs><mask id="head" maskUnits="userSpaceOnUse" x="0" y="0" width="510" height="510" style="mask-type:alpha">'+image('head-mask.svg',86.048,134,308.374,287.553)+'</mask></defs>'
head += image('head-material.svg',86.048,134,309,288)
head += '<g mask="url(#head)">'+image('head-light.svg',69.998,116.396,340.477,321.206)
head += '<g transform="translate(136.3655 175.3405) rotate(18.4)">'+image('tip-light.svg',-59.045,-66.587,118.09,133.174)+'</g>'
head += '<g style="mix-blend-mode:color-burn" transform="translate(148.393 190.345) rotate(-89.84) scale(1 -1)">'+image('tip-shade.svg',-62.3325,-72.1185,124.665,144.237)+'</g>'
head += image('head-shade.svg',329.594,118.394,31.6672,128.459,'style="mix-blend-mode:color-burn"')+'</g>'
head += image('head-shadow.svg',78.435,136.565,323.784,297.905)
# The translucent grip needs a knockout so the shaft ends at its curved shoulder.
import xml.etree.ElementTree as ET
grip_root = ET.parse(src/'grip.svg').getroot()
grip_path = next(n.attrib['d'] for n in grip_root.iter() if n.attrib.get('id') == 'stroke0_0_35')
knockout = '<defs><mask id="shaft-join" maskUnits="userSpaceOnUse" x="0" y="0" width="510" height="510"><rect width="510" height="510" fill="white"/><path transform="translate(177.822 409.145)" d="'+grip_path+'" fill="black"/></mask></defs>'
shaft = head+image('face.svg',85.625,134,309.375,288)+image('edge.svg',84.620,133,311.38,290)
svg('glyph.svg',knockout+'<g mask="url(#shaft-join)">'+shaft+'</g>'+image('grip.svg',177.822,409.145,153.206,413.079)+image('grip-edge.svg',202.505,408.145,103.841,363.715))
svg('glyph-shadow.svg','<defs><filter id="shadowBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter></defs>'+image('shadow.png',72,152,333,361,'preserveAspectRatio="xMidYMid slice" filter="url(#shadowBlur)"'))
