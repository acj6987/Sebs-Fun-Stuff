# Alexa Computer Control

A website that lets Alexa control your computer: move the mouse, change the
volume, open websites and apps, and more.

## Start it

1. Install [Python](https://www.python.org/downloads/) if you don't have it.
2. Download this whole folder onto the computer you want to control.
3. Double-click `start-windows.bat` (Windows) or `start-mac.command` (Mac).
   On Linux run `sudo setcap cap_net_bind_service=+ep "$(readlink -f "$(which python3)")"`
   once, install `xdotool`, then run `python3 computer_helper.py`.
   (That lets every Python program use low ports such as 80.)
4. The website opens at <http://localhost>. If the firewall asks, allow
   **private networks**.
5. Say **"Alexa, discover devices"** and wait about a minute.

Keep the black window open. Alexa can only control the computer while it is
running, and can't wake it up once it is asleep.

## Things to say

- "Alexa, turn on mouse left" / "Alexa, set mouse left to 50"
- "Alexa, turn on mouse click"
- "Alexa, set computer volume to 30"
- "Alexa, turn on my YouTube"

Say "turn on" even for things that aren't lights. The website has the full list
and lets you add your own. After adding one, say "Alexa, discover devices" again.

## If Alexa can't find it

- The Echo and the computer must be on the same Wi-Fi, not a guest network.
- In the Alexa app: add a device → Light → Philips Hue →
  "Philips Hue Bridge V1 (round)".
- Unplug the Echo for ten seconds, then discover again.
- If the website says port 80 is busy, close other web server programs
  (such as IIS, Apache or Skype).
- Some Echo models don't find this kind of pretend hub, and Amazon's updates
  sometimes break it. It isn't an official Amazon feature.
- On a Mac, allow Terminal under System Settings → Privacy & Security →
  Accessibility so it can move the mouse and press keys.

## Is it safe?

The settings website only opens on the computer itself. But anyone on your home
Wi-Fi could press the buttons you've left ticked, just like they could talk to
your Echo. They can't add new ones. Only run it on a network you trust.

## Tests

`python3 -m unittest`
