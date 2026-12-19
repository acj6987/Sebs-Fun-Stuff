# 🤖⛏️ Robo Dig World — a Roblox game 🐾

You are a robot! Dig for treasure, make cool stuff, hatch loads of animals,
and keep them in enclosures at your base. You can fly too!

## What's in it

- 🤖 **You are a robot.** Tap **🎨 Colour** to change your colour.
- ⛏️ **Digging.** Go to the big Dig Pit. Tap a block, or hold the **DIG!** button.
  The deeper you dig, the better the stuff: Dirt → Stone → Coal → Iron → Gold → 💎 Crystal.
  Blocks grow back after a while.
- 🎒 **A bag with 20 spaces.** Tap a space to hatch eggs, put decorations at your
  base, move things or throw them away.
- 🔨 **Make stuff:** enclosures, eggs, better drills, Speed Wheels, Rocket Boots,
  lamps, trees, flowers, statues, fountains and Super Eggs.
- 🐾 **32 kinds of animals:** dogs, cats, bunnies, pandas, tigers, elephants,
  giraffes, unicorns, Robo Dogs, dragons... and super rare Legendary ones.
  Up to 3 can follow you around.
- 🏡 **Enclosures.** Up to 4 pens at your base, with 6 animals in each.
  Your animals walk around inside them.
- ✈️ **Flying.** Tap **✈️ Fly**, then use **⬆️ Up** and **⬇️ Down**. Tap **🛬 Land** to stop.
- 💾 **Saving.** Your bag, animals, pens and upgrades save.

Everything works by tapping buttons, so you don't need a keyboard to play.

---

## How to put it into Roblox (a grown-up may need to help)

You need **Roblox Studio** on a computer. It's free from roblox.com/create.

1. Open Roblox Studio and make a new **Baseplate** game.
2. **The server script:**
   - On the right, in **Explorer**, find **ServerScriptService**.
   - Click the **+** next to it and choose **Script**.
   - Delete the line that's already in it.
   - Copy everything in `RoboDigServer.server.lua` and paste it in.
3. **The screen buttons script:**
   - In Explorer, open **StarterPlayer** and find **StarterPlayerScripts**.
   - Click the **+** next to it and choose **LocalScript**.
   - Delete the line that's already in it.
   - Copy everything in `RoboDigClient.client.lua` and paste it in.
4. Press **▶ Play** to try it!

### To make saving work

Saving only works once the game is published:

1. **File → Publish to Roblox**, and give it a name.
2. **Home → Game Settings → Security**, and turn on
   **Enable Studio Access to API Services**.

If saving isn't on, the game still works and tells you "⚠️ not saving".
It will never wipe an old save.

### Changing things

At the top of the server script there's a **SETTINGS** part. You can change
the numbers there, like how many animals follow you or how fast blocks grow back.
**Don't change `SAVE_NAME`** once people have played, or their saved stuff
will seem to disappear.
