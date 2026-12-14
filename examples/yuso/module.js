Module.arguments = [
    '-machine', 'q35', '-cpu', 'SandyBridge', '-m', '512M', '-smp', '1',
    '-accel', 'tcg,tb-size=128,thread=multi', '-L', '/pack',
    '-bios', '/pack/OVMF.4m.fd', '-drive', 'file=/pack/yuso.img,format=raw',
    '-device', 'ich9-usb-ehci1,id=ehci',
    '-device', 'usb-kbd,bus=ehci.0,usb_version=2',
    '-device', 'usb-mouse,bus=ehci.0,usb_version=2',
    '-nic', 'none', '-serial', 'stdio', '-vga', 'std', '-display', 'wasm'
];
