import http.client
import json
import os
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest import mock

import computer_helper as ch


class HelperTest(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        ch.SETTINGS = Path(self.folder.name) / "s.json"
        self.done = []
        patch = mock.patch.object(ch, "do_action", lambda b, on, level: self.done.append((b["name"], on, level)))
        patch.start()
        self.addCleanup(patch.stop)
        self.helper = ch.Handler.helper = ch.Helper()
        self.server = ch.Server(("127.0.0.1", 0), ch.Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def ask(self, method, path, data=None, **headers):
        c = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
        headers = {k.replace("_", "-"): v for k, v in headers.items()}
        c.request(method, path, None if data is None else json.dumps(data), headers)
        r = c.getresponse()
        body = r.read()
        c.close()
        return r.status, body if path.endswith("xml") else json.loads(body)

    def site(self, path, data, **headers):
        return self.ask("POST", "/site/" + path, data, **{"Content_Type": "application/json", **headers})

    def wait(self):
        end = time.time() + 2
        while not self.done and time.time() < end:
            time.sleep(.01)
        return self.done

    def test_alexa_finds_and_uses_buttons(self):
        self.assertIn(b"device:Basic:1", self.ask("GET", "/description.xml")[1])
        user = self.ask("POST", "/api", {"devicetype": "Echo"})[1][0]["success"]["username"]
        lights = self.ask("GET", f"/api/{user}/lights")[1]
        self.assertEqual(len({v["uniqueid"] for v in lights.values()}), len(ch.BUILT_IN))
        reply = self.ask("PUT", f"/api/{user}/lights/8/state", {"on": True, "bri": 127})[1]
        self.assertEqual(reply[0], {"success": {"/lights/8/state/on": True}})
        self.assertEqual(self.wait(), [("mouse left", True, 50)])
        self.assertTrue(self.ask("GET", f"/api/{user}/lights/8")[1]["state"]["on"])

    def test_off(self):
        self.ask("PUT", "/api/u/lights/1/state", {"on": False})
        self.assertEqual(self.wait(), [("computer volume", False, None)])

    def test_hidden_buttons_cannot_be_used(self):
        self.site("enable", {"id": 15, "enabled": False})
        self.assertNotIn("15", self.ask("GET", "/api/u/lights")[1])
        self.assertIn("error", self.ask("PUT", "/api/u/lights/15/state", {"on": True})[1][0])

    def test_custom_buttons_are_saved_and_numbers_not_reused(self):
        add = lambda name: self.site("add", {"name": name, "kind": "website", "detail": "example.com"})
        self.assertEqual(add("my game")[0], 200)
        self.assertEqual(add("My Game")[0], 400)
        self.assertEqual(ch.Helper().find(101)["detail"], "https://example.com")
        self.site("delete", {"id": 101})
        add("other")
        self.assertIsNone(self.helper.find(101))
        self.assertEqual(self.helper.find(102)["name"], "other")

    def test_bad_custom_buttons(self):
        for kind, detail in (("website", "file:///etc/passwd"), ("website", "javascript://x"), ("app", ""), ("evil", "x")):
            self.assertEqual(self.site("add", {"name": "thing", "kind": kind, "detail": detail})[0], 400)

    def test_other_websites_are_blocked(self):
        self.assertEqual(self.site("try", {"id": 1}, Origin="https://evil.example")[0], 403)
        self.assertEqual(self.site("try", {"id": 1}, Host="evil.example")[0], 403)
        self.assertEqual(self.site("try", {"id": 1}, Content_Type="text/plain")[0], 400)
        self.assertEqual(self.ask("PUT", "/api/u/lights/1/state", {"on": True}, Host="evil.example")[0], 403)
        self.assertEqual(self.done, [])

    def test_search_reply(self):
        replies = [r.decode() for r in ch.search_replies(self.helper, "192.168.1.5")]
        self.assertEqual(len(replies), 3)
        for r in replies:
            self.assertIn("LOCATION: http://192.168.1.5:80/description.xml\r\n", r)
            self.assertTrue(r.endswith("\r\n\r\n"))


if __name__ == "__main__":
    unittest.main()
