export interface AndroidControlSpec {
  id: string;
  iconKey:
    | 'lock'
    | 'flashlight'
    | 'camera'
    | 'screenshot'
    | 'screenrecord'
    | 'volume'
    | 'brightness'
    | 'wifi'
    | 'bluetooth'
    | 'mobiledata'
    | 'location'
    | 'apps'
    | 'notifications'
    | 'clipboard'
    | 'files'
    | 'power';
  titleEn: string;
  titleBn: string;
  category: 'system' | 'connectivity' | 'media' | 'files_apps';
  risk: 'safe' | 'confirm';
  confirmPromptBn?: string;
  summaryBn: string;
  shellCommandOn: string;
  shellCommandOff?: string;
  exampleVoiceBn: string;
}

export const ANDROID_CONTROLS: AndroidControlSpec[] = [
  {
    id: 'lock_screen',
    iconKey: 'lock',
    titleEn: 'Screen Lock / Unlock',
    titleBn: 'স্ক্রিন লক ও আনলক',
    category: 'system',
    risk: 'confirm',
    confirmPromptBn: 'জান, ফোন লক করার রুট কমান্ড কি সত্যিই চালাবে?',
    summaryBn: 'অ্যাক্সেসিবিলিটি সার্ভিস বা Magisk Root কী-ইভেন্ট দিয়ে স্ক্রিন লক।',
    shellCommandOn: 'su -c "input keyevent 26"',
    shellCommandOff: 'su -c "input keyevent 82"',
    exampleVoiceBn: '“মুন্নি, ফোন লক করো”',
  },
  {
    id: 'flashlight',
    iconKey: 'flashlight',
    titleEn: 'Flashlight ON / OFF',
    titleBn: 'ফ্ল্যাশলাইট কন্ট্রোল',
    category: 'system',
    risk: 'safe',
    summaryBn: 'Termux:API দিয়ে ক্যামেরার টর্চলাইট চালু বা বন্ধ করা।',
    shellCommandOn: 'termux-torch on',
    shellCommandOff: 'termux-torch off',
    exampleVoiceBn: '“মুন্নি, টর্চ লাইট জ্বালাও”',
  },
  {
    id: 'wifi',
    iconKey: 'wifi',
    titleEn: 'Wi-Fi ON / OFF',
    titleBn: 'ওয়াই-ফাই নিয়ন্ত্রণ',
    category: 'connectivity',
    risk: 'safe',
    summaryBn: 'Magisk Root শেলের মাধ্যমে ওয়াই-ফাই অন বা অফ করা।',
    shellCommandOn: 'su -c "svc wifi enable"',
    shellCommandOff: 'su -c "svc wifi disable"',
    exampleVoiceBn: '“মুন্নি, ওয়াই-ফাই চালু করো”',
  },
  {
    id: 'bluetooth',
    iconKey: 'bluetooth',
    titleEn: 'Bluetooth ON / OFF',
    titleBn: 'ব্লুটুথ নিয়ন্ত্রণ',
    category: 'connectivity',
    risk: 'safe',
    summaryBn: 'Root শেলের মাধ্যমে ব্লুটুথ কানেক্টিভিটি অন বা অফ করা।',
    shellCommandOn: 'su -c "svc bluetooth enable"',
    shellCommandOff: 'su -c "svc bluetooth disable"',
    exampleVoiceBn: '“মুন্নি, ব্লুটুথ অন করো”',
  },
  {
    id: 'mobile_data',
    iconKey: 'mobiledata',
    titleEn: 'Mobile Data',
    titleBn: 'মোবাইল ডেটা কন্ট্রোল',
    category: 'connectivity',
    risk: 'confirm',
    confirmPromptBn: 'জান, মোবাইল ডেটা পরিবর্তন করতে রুট কমান্ড চালাতে চাও?',
    summaryBn: 'অ্যান্ড্রয়েড রুট অনুমতিতে মোবাইল ডেটা চালু/বন্ধ করা।',
    shellCommandOn: 'su -c "svc data enable"',
    shellCommandOff: 'su -c "svc data disable"',
    exampleVoiceBn: '“মুন্নি, মোবাইল ডেটা চালু করো”',
  },
  {
    id: 'location_gps',
    iconKey: 'location',
    titleEn: 'GPS & Location',
    titleBn: 'GPS ও লোকেশন সেটিংস',
    category: 'connectivity',
    risk: 'confirm',
    confirmPromptBn: 'জান, লোকেশন সার্ভিস পরিবর্তন করতে নিশ্চিত করো।',
    summaryBn: 'Secure Settings-এর মাধ্যমে লোকেশন মোড নিয়ন্ত্রণ।',
    shellCommandOn: 'su -c "settings put secure location_mode 3"',
    shellCommandOff: 'su -c "settings put secure location_mode 0"',
    exampleVoiceBn: '“মুন্নি, লোকেশন অন করো”',
  },
  {
    id: 'volume',
    iconKey: 'volume',
    titleEn: 'Media & Call Volume',
    titleBn: 'ভলিউম নিয়ন্ত্রণ',
    category: 'media',
    risk: 'safe',
    summaryBn: 'মিডিয়া, কল ও রিংগার ভলিউম বাড়ানো বা কমানো।',
    shellCommandOn: 'termux-volume music 12',
    shellCommandOff: 'termux-volume music 4',
    exampleVoiceBn: '“মুন্নি, সাউন্ড বাড়াও”',
  },
  {
    id: 'brightness',
    iconKey: 'brightness',
    titleEn: 'Screen Brightness',
    titleBn: 'ডিসপ্লে ব্রাইটনেস',
    category: 'system',
    risk: 'safe',
    summaryBn: 'ম্যানুয়াল বা আরামদায়ক রাতের ব্রাইটনেস সেট করা।',
    shellCommandOn: 'su -c "settings put system screen_brightness 210"',
    shellCommandOff: 'su -c "settings put system screen_brightness 45"',
    exampleVoiceBn: '“মুন্নি, ব্রাইটনেস কমাও”',
  },
  {
    id: 'screenshot',
    iconKey: 'screenshot',
    titleEn: 'Screenshot Capture',
    titleBn: 'স্ক্রিনশট নেওয়া',
    category: 'media',
    risk: 'safe',
    summaryBn: 'বর্তমান স্ক্রিনের ছবি Pictures/Munni ফোল্ডারে সেভ করা।',
    shellCommandOn:
      'su -c "mkdir -p /sdcard/Pictures/Munni && screencap -p /sdcard/Pictures/Munni/shot_$(date +%s).png"',
    exampleVoiceBn: '“মুন্নি, একটা স্ক্রিনশট নাও”',
  },
  {
    id: 'screenrecord',
    iconKey: 'screenrecord',
    titleEn: 'Screen Recording',
    titleBn: 'স্ক্রিন রেকর্ডিং',
    category: 'media',
    risk: 'confirm',
    confirmPromptBn: 'জান, ১০ সেকেন্ডের স্ক্রিন রেকর্ডিং শুরু করতে চাও?',
    summaryBn: 'অনুমতি নিয়ে স্ক্রিনের ভিডিও রেকর্ড করে সেভ করা।',
    shellCommandOn:
      'su -c "screenrecord --time-limit 10 /sdcard/Movies/munni_rec_$(date +%s).mp4"',
    exampleVoiceBn: '“মুন্নি, স্ক্রিন রেকর্ড শুরু করো”',
  },
  {
    id: 'camera_photo',
    iconKey: 'camera',
    titleEn: 'Camera Photo (With Consent)',
    titleBn: 'ক্যামেরা ছবি (অনুমতিসহ)',
    category: 'media',
    risk: 'confirm',
    confirmPromptBn: 'জান, গোপনে নয়—তোমার অনুমতি নিয়েই কি ক্যামেরা দিয়ে ছবি তুলবে?',
    summaryBn: 'শুধুমাত্র সরাসরি অনুমতির পর ক্যামেরা দিয়ে ছবি তোলা।',
    shellCommandOn:
      'termux-camera-photo -c 0 /sdcard/DCIM/munni_photo_$(date +%s).jpg',
    exampleVoiceBn: '“মুন্নি, ক্যামেরা দিয়ে ছবি তোলো”',
  },
  {
    id: 'apps_launcher',
    iconKey: 'apps',
    titleEn: 'Apps Launch & Stop',
    titleBn: 'অ্যাপ চালু ও বন্ধ',
    category: 'files_apps',
    risk: 'confirm',
    confirmPromptBn: 'জান, নির্দিষ্ট অ্যাপ চালু বা বন্ধ করার কমান্ড চালাবে?',
    summaryBn: 'ইনস্টল থাকা অ্যাপ খোলা বা অপ্রয়োজনীয় ব্যাকগ্রাউন্ড অ্যাপ বন্ধ করা।',
    shellCommandOn:
      'su -c "monkey -p com.google.android.youtube -c android.intent.category.LAUNCHER 1"',
    shellCommandOff: 'su -c "am force-stop com.google.android.youtube"',
    exampleVoiceBn: '“মুন্নি, ইউটিউব খোলো”',
  },
  {
    id: 'notifications',
    iconKey: 'notifications',
    titleEn: 'Notifications Reader',
    titleBn: 'নোটিফিকেশন ও SMS পড়া',
    category: 'files_apps',
    risk: 'safe',
    summaryBn: 'নতুন নোটিফিকেশন ও মেসেজ তালিকা পড়ে শোনানো।',
    shellCommandOn: 'termux-notification-list',
    exampleVoiceBn: '“মুন্নি, নতুন কী নোটিফিকেশন এসেছে?”',
  },
  {
    id: 'clipboard',
    iconKey: 'clipboard',
    titleEn: 'Clipboard Read / Write',
    titleBn: 'ক্লিপবোর্ড পড়া ও লেখা',
    category: 'files_apps',
    risk: 'safe',
    summaryBn: 'ফোনের ক্লিপবোর্ড থেকে টেক্সট পড়া বা কপি করা।',
    shellCommandOn: 'termux-clipboard-get',
    exampleVoiceBn: '“মুন্নি, ক্লিপবোর্ডে কী কপি আছে দেখো”',
  },
  {
    id: 'file_manager',
    iconKey: 'files',
    titleEn: 'File Search & Organize',
    titleBn: 'ফাইল খোঁজা ও পরিচালনা',
    category: 'files_apps',
    risk: 'confirm',
    confirmPromptBn: 'জান, ফোনের ফাইল সিস্টেমে সার্চ/কমান্ড চালাতে চাও?',
    summaryBn: 'ডাউনলোড ও ডকুমেন্ট ফোল্ডারে ফাইল খোঁজা, তৈরি, কপি বা সরানো।',
    shellCommandOn: 'find /sdcard/Download -maxdepth 2 -type f',
    exampleVoiceBn: '“মুন্নি, ডাউনলোড ফোল্ডারের ফাইল দেখাও”',
  },
  {
    id: 'power_reboot',
    iconKey: 'power',
    titleEn: 'Restart & Shutdown',
    titleBn: 'রিস্টার্ট ও শাটডাউন',
    category: 'system',
    risk: 'confirm',
    confirmPromptBn:
      'সতর্কতা জান! এটি তোমার Rooted ফোন রিস্টার্ট/শাটডাউন করবে। তুমি কি সত্যিই নিশ্চিত?',
    summaryBn: 'Magisk Root অনুমতির মাধ্যমে নিরাপদ নিশ্চিতকরণের পর ফোন Restart/Shutdown।',
    shellCommandOn: 'su -c "svc power reboot"',
    shellCommandOff: 'su -c "svc power shutdown"',
    exampleVoiceBn: '“মুন্নি, আমার ফোন রিস্টার্ট করো”',
  },
];

export const TERMUX_COMPANION_SCRIPT = `#!/usr/bin/env python3
"""
Munni AI — Termux + Magisk Root Companion Bridge (Localhost)
Run on your rooted Android phone inside Termux:
  pkg install python termux-api
  python munni_bridge.py
"""
from http.server import BaseHTTPRequestHandler, HTTPServer
import json, subprocess, os

AUTH_TOKEN = os.environ.get("MUNNI_BRIDGE_TOKEN", "munni-secret-token")
PORT = 8765

class MunniBridgeHandler(BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        self.send_response(200)
        self._cors()
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"ok": True, "device": "rooted-android"}).encode())

    def do_POST(self):
        auth = self.headers.get("Authorization", "")
        if AUTH_TOKEN and auth != f"Bearer {AUTH_TOKEN}":
            self.send_response(401)
            self._cors()
            self.end_headers()
            self.wfile.write(b'{"error":"Unauthorized"}')
            return
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length) or "{}")
        cmd = body.get("command", "").strip()
        if not cmd:
            self.send_response(400)
            self._cors()
            self.end_headers()
            self.wfile.write(b'{"error":"No command"}')
            return
        res = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=15)
        self.send_response(200)
        self._cors()
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({
            "ok": res.returncode == 0,
            "stdout": res.stdout[:4000],
            "stderr": res.stderr[:2000]
        }).encode())

if __name__ == "__main__":
    print(f"Munni AI Root Bridge running on http://127.0.0.1:{PORT}")
    HTTPServer(("127.0.0.1", PORT), MunniBridgeHandler).serve_forever()
`;
