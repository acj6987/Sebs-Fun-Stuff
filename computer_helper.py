#!/usr/bin/env python3
"""Alexa Computer Control.

Run this on the computer you want to control, then open http://localhost

It pretends to be a Philips Hue light hub on your home network. Alexa already
knows how to talk to those, so every "light" she finds is really a computer
action. Needs only Python 3.8+ - nothing else to install.
"""
import collections
import ctypes
import hashlib
import ipaddress
import json
import os
import queue
import secrets
import shlex
import socket
import socketserver
import struct
import subprocess
import sys
import threading
import time
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
SETTINGS = Path(os.environ.get("HELPER_SETTINGS", HERE / "my_settings.json"))
WINDOWS, MAC = os.name == "nt", sys.platform == "darwin"
MAX_BUTTONS = 45  # Alexa can stop showing any devices if a hub has 50 or more

# number, spoken name, icon, group, what it does, detail
# Never change the numbers: Alexa remembers buttons by them.
BUILT_IN = [
    (1, "computer volume", "🔊", "Sound", "volume", ""),
    (2, "computer mute", "🔇", "Sound", "key", "mute"),
    (3, "computer play", "⏯️", "Sound", "key", "playpause"),
    (4, "next song", "⏭️", "Sound", "key", "next"),
    (5, "last song", "⏮️", "Sound", "key", "previous"),
    (6, "mouse up", "⬆️", "Mouse", "mouse", "up"),
    (7, "mouse down", "⬇️", "Mouse", "mouse", "down"),
    (8, "mouse left", "⬅️", "Mouse", "mouse", "left"),
    (9, "mouse right", "➡️", "Mouse", "mouse", "right"),
    (10, "mouse click", "🖱️", "Mouse", "click", "left"),
    (11, "right click", "👉", "Mouse", "click", "right"),
    (12, "scroll up", "🔼", "Mouse", "scroll", "up"),
    (13, "scroll down", "🔽", "Mouse", "scroll", "down"),
    (14, "computer desktop", "🖥️", "Computer", "key", "desktop"),
    (15, "computer lock", "🔒", "Computer", "lock", ""),
    (16, "computer sleep", "😴", "Computer", "sleep", ""),
    (17, "my YouTube", "📺", "Open things", "website", "https://www.youtube.com"),
    (18, "my Google", "🔎", "Open things", "website", "https://www.google.com"),
]
FIRST_CUSTOM_ID = 101


# ---------------------------------------------------------------- the actions

def run(*command):
    subprocess.run(command, check=True, timeout=10,
                   stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def windows_keys(*codes):
    user32 = ctypes.windll.user32
    for code in codes:
        user32.keybd_event(code, 0, 0, 0)
    for code in reversed(codes):
        user32.keybd_event(code, 0, 2, 0)


def mac_script(script):
    run("osascript", "-e", script)


class MacPoint(ctypes.Structure):
    _fields_ = [("x", ctypes.c_double), ("y", ctypes.c_double)]


def mac_mouse(dx=0, dy=0, button=None):
    """Move the mouse, or click if a button is given."""
    q = ctypes.CDLL("/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices")
    q.CGEventCreate.restype = q.CGEventCreateMouseEvent.restype = ctypes.c_void_p
    q.CGEventCreate.argtypes = [ctypes.c_void_p]
    q.CGEventGetLocation.restype = MacPoint
    q.CGEventGetLocation.argtypes = [ctypes.c_void_p]
    q.CGEventCreateMouseEvent.argtypes = [ctypes.c_void_p, ctypes.c_uint32, MacPoint, ctypes.c_uint32]
    q.CGEventPost.argtypes = [ctypes.c_uint32, ctypes.c_void_p]
    q.CFRelease.argtypes = [ctypes.c_void_p]
    here = q.CGEventCreate(None)
    spot = q.CGEventGetLocation(here)
    q.CFRelease(here)
    spot = MacPoint(max(0, spot.x + dx), max(0, spot.y + dy))
    kinds = {None: [5], "left": [1, 2], "right": [3, 4]}[button]
    for kind in kinds:
        event = q.CGEventCreateMouseEvent(None, kind, spot, 1 if button == "right" else 0)
        q.CGEventPost(0, event)
        q.CFRelease(event)


def set_volume(percent):
    if WINDOWS:
        # Each volume key press is 2%. Go to zero, then up to the right place.
        for _ in range(50):
            windows_keys(0xAE)
        for _ in range(round(percent / 2)):
            windows_keys(0xAF)
    elif MAC:
        mac_script(f"set volume output volume {percent}")
    else:
        run("pactl", "set-sink-volume", "@DEFAULT_SINK@", f"{percent}%")


def press_key(name):
    if WINDOWS:
        windows_keys(*{"mute": [0xAD], "playpause": [0xB3], "next": [0xB0],
                       "previous": [0xB1], "desktop": [0x5B, 0x44]}[name])
    elif MAC:
        mac_script({
            "mute": "set volume output muted (not (output muted of (get volume settings)))",
            "playpause": 'tell application "System Events" to key code 49',
            "next": 'tell application "Music" to next track',
            "previous": 'tell application "Music" to previous track',
            "desktop": 'tell application "System Events" to key code 103',
        }[name])
    else:
        run("xdotool", "key", {"mute": "XF86AudioMute", "playpause": "XF86AudioPlay",
                               "next": "XF86AudioNext", "previous": "XF86AudioPrev",
                               "desktop": "super+d"}[name])


def move_mouse(direction, pixels):
    dx, dy = {"up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0)}[direction]
    dx, dy = dx * pixels, dy * pixels
    if WINDOWS:
        spot = (ctypes.c_long * 2)()
        ctypes.windll.user32.GetCursorPos(ctypes.byref(spot))
        ctypes.windll.user32.SetCursorPos(spot[0] + dx, spot[1] + dy)
    elif MAC:
        mac_mouse(dx, dy)
    else:
        run("xdotool", "mousemove_relative", "--", str(dx), str(dy))


def click(button):
    if WINDOWS:
        for flag in {"left": (0x02, 0x04), "right": (0x08, 0x10)}[button]:
            ctypes.windll.user32.mouse_event(flag, 0, 0, 0, 0)
    elif MAC:
        mac_mouse(button=button)
    else:
        run("xdotool", "click", {"left": "1", "right": "3"}[button])


def scroll(direction, notches):
    if WINDOWS:
        amount = 120 * notches * (1 if direction == "up" else -1)
        ctypes.windll.user32.mouse_event(0x0800, 0, 0, ctypes.c_ulong(amount), 0)
    elif MAC:
        mac_script(f'tell application "System Events" to key code {116 if direction == "up" else 121}')
    else:
        run("xdotool", "click", "--repeat", str(notches), "4" if direction == "up" else "5")


def lock():
    if WINDOWS:
        ctypes.windll.user32.LockWorkStation()
    elif MAC:
        mac_script('tell application "System Events" to keystroke "q" using {control down, command down}')
    else:
        run("loginctl", "lock-session")


def sleep():
    if WINDOWS:
        run("rundll32.exe", "powrprof.dll,SetSuspendState", "0,1,0")
    elif MAC:
        run("pmset", "sleepnow")
    else:
        run("systemctl", "suspend")


def open_app(app):
    if WINDOWS:
        os.startfile(app)
    elif MAC:
        run("open", "-a", app)
    else:
        subprocess.Popen(shlex.split(app), start_new_session=True,
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def do_action(button, on, level):
    """level is 1-100 if Alexa was given a number, otherwise None."""
    kind, detail = button["kind"], button["detail"]
    if kind == "volume":
        set_volume((level or 50) if on else 0)
    elif kind == "key" and (on or detail in ("mute", "playpause")):
        press_key(detail)
    elif not on:
        return  # "turn off YouTube" has nothing to do
    elif kind == "mouse":
        move_mouse(detail, (level or 20) * 10)
    elif kind == "click":
        click(detail)
    elif kind == "scroll":
        scroll(detail, max(1, round((level or 50) / 10)))
    elif kind == "lock":
        lock()
    elif kind == "sleep":
        sleep()
    elif kind == "website":
        if not webbrowser.open(detail):
            raise RuntimeError("no web browser found")
    elif kind == "app":
        open_app(detail)


# --------------------------------------------------------- buttons and settings

class Helper:
    def __init__(self):
        self.lock = threading.RLock()
        self.log = collections.deque(maxlen=30)
        self.log_number = 0
        self.alexa_searched = self.alexa_connected = None
        self.port = 80
        self.states = {}
        self.jobs = queue.Queue(maxsize=20)
        self.settings = {"hub": secrets.token_hex(3), "off": [], "custom": []}
        if SETTINGS.exists():
            self.settings.update(json.loads(SETTINGS.read_text("utf-8")))
        else:
            self.save()
        self.mac = "001788" + self.settings["hub"]
        self.bridge_id = (self.mac[:6] + "fffe" + self.mac[6:]).upper()
        self.uuid = "2f402f80-da50-11e1-9b23-" + self.mac
        threading.Thread(target=self.worker, daemon=True).start()

    def save(self):
        temporary = SETTINGS.with_suffix(".tmp")
        temporary.write_text(json.dumps(self.settings, indent=2), "utf-8")
        os.replace(temporary, SETTINGS)

    def buttons(self):
        with self.lock:
            rows = [dict(zip(("id", "name", "icon", "group", "kind", "detail"), row), custom=False)
                    for row in BUILT_IN]
            rows += [dict(row, icon="🌐" if row["kind"] == "website" else "🚀",
                          group="Open things", custom=True) for row in self.settings["custom"]]
            for row in rows:
                row["enabled"] = row["id"] not in self.settings["off"]
            return rows

    def find(self, number):
        return next((b for b in self.buttons() if str(b["id"]) == str(number)), None)

    def note(self, text, kind="info"):
        with self.lock:
            self.log_number += 1
            self.log.append({"n": self.log_number, "time": time.strftime("%H:%M:%S"),
                             "text": text, "kind": kind})
        print(time.strftime("%H:%M:%S"), text, flush=True)

    def press(self, button, on, level, who):
        # Actions run one at a time in the background so Alexa gets a fast answer.
        try:
            self.jobs.put_nowait((button, on, level, who))
        except queue.Full:
            self.note("Too many things at once - skipped " + button["name"], "bad")

    def worker(self):
        while True:
            button, on, level, who = self.jobs.get()
            extra = " (off)" if not on else f" ({level})" if level else ""
            try:
                do_action(button, on, level)
                self.note(f"{who}: {button['name']}{extra}", who.lower())
            except Exception as error:  # one broken action must not stop the rest
                reason = f"{error.filename} is not installed or not found" \
                    if isinstance(error, FileNotFoundError) and error.filename else error
                self.note(f"{button['name']} didn't work: {reason}", "bad")

    def add(self, name, kind, detail):
        name, detail = " ".join(str(name).split()), str(detail).strip()
        if not 2 <= len(name) <= 32 or not all(c.isalnum() or c in " '-" for c in name):
            raise ValueError("Pick a name with 2 to 32 letters or numbers.")
        if kind == "website":
            if "://" not in detail:
                detail = "https://" + detail
            parts = urlsplit(detail)
            if parts.scheme not in ("http", "https") or not parts.hostname:
                raise ValueError("That doesn't look like a website address.")
        elif kind != "app" or not detail:
            raise ValueError("Type the app you want to open.")
        if len(detail) > 500:
            raise ValueError("That's too long.")
        with self.lock:
            existing = self.buttons()
            if any(b["name"].lower() == name.lower() for b in existing):
                raise ValueError("You already have a button with that name.")
            if len(existing) >= MAX_BUTTONS:
                raise ValueError("That's the most buttons Alexa can handle. Delete one first.")
            # Never reuse a number, or Alexa would mix up the old and new buttons.
            number = max(self.settings.get("next", FIRST_CUSTOM_ID),
                         max(b["id"] for b in existing) + 1, FIRST_CUSTOM_ID)
            self.settings["next"] = number + 1
            self.settings["custom"].append({"id": number, "name": name, "kind": kind, "detail": detail})
            self.save()

    def delete(self, number):
        with self.lock:
            self.settings["custom"] = [b for b in self.settings["custom"] if b["id"] != number]
            self.settings["off"] = [n for n in self.settings["off"] if n != number]
            self.save()

    def enable(self, number, enabled):
        with self.lock:
            off = set(self.settings["off"]) - {number}
            self.settings["off"] = sorted(off if enabled else off | {number})
            self.save()

    # What a light looks like to Alexa
    def light(self, button):
        on, brightness = self.states.get(button["id"], (False, 127))
        h = hashlib.md5(f"{self.mac}-{button['id']}".encode()).hexdigest()
        unique = "00:" + ":".join(h[i:i + 2] for i in range(0, 14, 2)) + "-01"
        return {"state": {"on": on, "bri": brightness, "alert": "none",
                          "mode": "homeautomation", "reachable": True},
                "type": "Dimmable light", "name": button["name"], "modelid": "LWB010",
                "manufacturername": "Philips", "productname": "Hue white lamp",
                "uniqueid": unique, "swversion": "1.0"}

    def lights(self):
        return {str(b["id"]): self.light(b) for b in self.buttons() if b["enabled"]}


def my_ip():
    """This computer's address on the home network (sends nothing)."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


# ------------------------------------------------- helping Alexa find the hub

def search_replies(helper, ip):
    uid = "uuid:" + helper.uuid
    basic = "urn:schemas-upnp-org:device:Basic:1"
    for st, usn in (("upnp:rootdevice", uid + "::upnp:rootdevice"), (uid, uid),
                    (basic, uid + "::" + basic)):
        yield ("HTTP/1.1 200 OK\r\nCACHE-CONTROL: max-age=60\r\nEXT:\r\n"
               f"LOCATION: http://{ip}:{helper.port}/description.xml\r\n"
               "SERVER: Linux/3.14.0 UPnP/1.0 IpBridge/1.24.0\r\n"
               f"hue-bridgeid: {helper.bridge_id}\r\nST: {st}\r\nUSN: {usn}\r\n\r\n").encode()


def answer_searches(helper):
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    if MAC:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEPORT, 1)
    try:
        sock.bind(("", 1900))
    except OSError as error:
        helper.note(f"Alexa won't be able to find this computer: {error}", "bad")
        return
    sock.settimeout(15)
    joined = set()
    while True:
        # Join again if the computer moves to a different network.
        ip = my_ip()
        if ip not in joined:
            try:
                sock.setsockopt(socket.IPPROTO_IP, socket.IP_ADD_MEMBERSHIP,
                                struct.pack("4s4s", socket.inet_aton("239.255.255.250"),
                                            socket.inet_aton(ip)))
                joined.add(ip)
            except OSError:
                pass
        try:
            data, sender = sock.recvfrom(2048)
        except socket.timeout:
            continue
        except OSError:
            time.sleep(1)
            continue
        text = data.decode("latin-1").lower()
        if not text.startswith("m-search") or not is_home_address(sender[0]):
            continue
        if not any(w in text for w in ("upnp:rootdevice", "ssdp:all", "device:basic:1")):
            continue
        helper.alexa_searched = time.time()
        for reply in search_replies(helper, ip):
            try:
                sock.sendto(reply, sender)
            except OSError:
                pass


def is_home_address(address):
    ip = ipaddress.ip_address(address)
    return ip.is_private or ip.is_loopback or ip.is_link_local


# ------------------------------------------------------------------ web server

class Server(ThreadingHTTPServer):
    daemon_threads = True
    # On Windows this option would let two copies fight over the same port.
    allow_reuse_address = not WINDOWS

    def server_bind(self):  # skips a slow name lookup in HTTPServer
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = "localhost", self.server_address[1]


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 20
    helper = None

    def log_message(self, *args):
        pass

    def reply(self, data, status=200, kind="application/json"):
        body = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "DENY")
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        size = int(self.headers.get("Content-Length") or 0)
        if not 0 <= size <= 8192:
            self.close_connection = True
            raise ValueError("Too big")
        data = json.loads(self.rfile.read(size) or b"{}")
        if not isinstance(data, dict):
            raise ValueError("Bad request")
        return data

    def from_this_computer(self):
        """The settings website only works on this computer, and other websites
        open in the browser must not be able to use it."""
        host = (self.headers.get("Host") or "").rsplit(":", 1)[0]
        origin = self.headers.get("Origin")
        return (ipaddress.ip_address(self.client_address[0]).is_loopback
                and host in ("localhost", "127.0.0.1")
                and (origin is None or urlsplit(origin).netloc == self.headers.get("Host")))

    def from_home(self):
        host = (self.headers.get("Host") or "").rsplit(":", 1)[0]
        try:
            ipaddress.ip_address(host or "127.0.0.1")
        except ValueError:
            return False
        return is_home_address(self.client_address[0])

    def handle_request(self):
        path = urlsplit(self.path).path
        try:
            if path == "/description.xml" or path == "/api" or path.startswith("/api/"):
                if self.from_home():
                    return self.alexa(path)
            elif self.from_this_computer():
                return self.website(path)
            self.close_connection = True
            self.reply({"error": "Open this page on the computer itself, at http://localhost"}, 403)
        except ValueError as error:
            self.reply({"error": str(error)}, 400)

    do_GET = do_POST = do_PUT = handle_request

    # The website
    def website(self, path):
        helper = self.helper
        if self.command == "GET":
            if path in ("/", "/index.html"):
                return self.reply((HERE / "index.html").read_bytes(), kind="text/html; charset=utf-8")
            if path == "/site/status":
                with helper.lock:
                    log = list(helper.log)
                return self.reply({"buttons": helper.buttons(), "log": log, "port": helper.port,
                                   "ip": my_ip(), "searched": helper.alexa_searched,
                                   "connected": helper.alexa_connected})
            return self.reply({"error": "Not found"}, 404)
        if self.command != "POST" or self.headers.get_content_type() != "application/json":
            self.close_connection = True
            return self.reply({"error": "Bad request"}, 400)
        data = self.body()
        if path == "/site/add":
            helper.add(data.get("name", ""), data.get("kind"), data.get("detail", ""))
            return self.reply({"ok": True})
        button = helper.find(data.get("id"))
        if not button:
            return self.reply({"error": "That button is gone."}, 404)
        if path == "/site/try":
            if button["kind"] == "click":  # it would click the Try button again, forever
                raise ValueError("Ask Alexa to try this one.")
            helper.press(button, True, None, "Website")
        elif path == "/site/enable":
            helper.enable(button["id"], bool(data.get("enabled")))
        elif path == "/site/delete":
            helper.delete(button["id"])
        else:
            return self.reply({"error": "Not found"}, 404)
        self.reply({"ok": True})

    # The pretend light hub
    def alexa(self, path):
        helper = self.helper
        if not ipaddress.ip_address(self.client_address[0]).is_loopback:
            if helper.alexa_connected is None:
                helper.note("Something on your home network connected - hopefully Alexa!", "alexa")
            helper.alexa_connected = time.time()
        ip = my_ip()
        if path == "/description.xml":
            return self.reply(f"""<?xml version="1.0" encoding="UTF-8" ?>
<root xmlns="urn:schemas-upnp-org:device-1-0">
<specVersion><major>1</major><minor>0</minor></specVersion>
<URLBase>http://{ip}:{helper.port}/</URLBase>
<device>
<deviceType>urn:schemas-upnp-org:device:Basic:1</deviceType>
<friendlyName>Computer Control ({ip})</friendlyName>
<manufacturer>Royal Philips Electronics</manufacturer>
<manufacturerURL>http://www.philips.com</manufacturerURL>
<modelDescription>Philips hue Personal Wireless Lighting</modelDescription>
<modelName>Philips hue bridge 2015</modelName>
<modelNumber>BSB002</modelNumber>
<modelURL>http://www.meethue.com</modelURL>
<serialNumber>{helper.mac}</serialNumber>
<UDN>uuid:{helper.uuid}</UDN>
</device>
</root>""".encode(), kind="text/xml")

        parts = path.strip("/").split("/")  # api / user / lights / number / state
        data = self.body() if self.command in ("POST", "PUT") else {}
        if len(parts) == 1 and self.command == "POST":
            return self.reply([{"success": {"username": "computercontrol"}}])
        if self.command == "GET":
            mac = ":".join(helper.mac[i:i + 2] for i in range(0, 12, 2))
            config = {"name": "Computer Control", "mac": mac, "dhcp": True,
                      "ipaddress": ip, "bridgeid": helper.bridge_id, "modelid": "BSB002",
                      "swversion": "01041302", "apiversion": "1.17.0", "linkbutton": True,
                      "portalservices": False,
                      "whitelist": {"computercontrol": {"name": "Alexa"}}}
            if len(parts) == 2 and parts[1] == "config" or len(parts) == 3 and parts[2] == "config":
                return self.reply(config)
            if len(parts) == 2:
                return self.reply({"lights": helper.lights(), "groups": {}, "config": config})
            if len(parts) == 3 and parts[2] == "lights":
                return self.reply(helper.lights())
            if len(parts) == 3 and parts[2] in ("groups", "scenes", "sensors", "rules", "schedules"):
                return self.reply({})
        if len(parts) >= 4 and parts[2] == "lights":
            button = helper.find(parts[3])
            if button and button["enabled"]:
                if self.command == "GET" and len(parts) == 4:
                    return self.reply(helper.light(button))
                if self.command == "PUT" and parts[4:] == ["state"]:
                    return self.change_light(button, data)
        self.reply([{"error": {"type": 3, "address": path, "description": "not available"}}])

    def change_light(self, button, data):
        on, brightness = data.get("on"), data.get("bri")
        if (on is not None and not isinstance(on, bool)) or \
                (brightness is not None and type(brightness) is not int):
            raise ValueError("Bad request")
        if on is not None or brightness is not None:
            old = self.helper.states.get(button["id"], (False, 127))
            new_on = on if on is not None else brightness > 0
            level = None
            if brightness is not None:
                brightness = max(1, min(254, brightness))
                level = max(1, round(brightness * 100 / 254))
            self.helper.states[button["id"]] = (new_on, brightness or old[1])
            self.helper.press(button, new_on, level if new_on else None, "Alexa")
        address = self.path.rstrip("/").split("/", 3)[3]
        self.reply([{"success": {f"/{address}/{key}": value}} for key, value in data.items()])


def main():
    helper = Handler.helper = Helper()
    wanted = int(os.environ.get("HELPER_PORT", 80))
    server = None
    for port in (wanted, 8080, 8181):
        try:
            server = Server(("", port), Handler)
            break
        except OSError as error:
            print(f"Couldn't use port {port}: {error}")
    if not server:
        sys.exit("No free port. Is this already running? Try http://localhost")
    helper.port = server.server_port
    address = "http://localhost" + ("" if helper.port == 80 else f":{helper.port}")
    threading.Thread(target=answer_searches, args=(helper,), daemon=True).start()
    helper.note("Ready! Open " + address)
    if helper.port != 80:
        helper.note("Alexa needs port 80, but another program has it. See the README.", "bad")
    if "--no-browser" not in sys.argv:
        webbrowser.open(address)
    print("Keep this window open. Close it to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
