--[[
	🤖⛏️ ROBO DIG WORLD — SERVER SCRIPT 🐾

	WHERE THIS GOES:
	  Roblox Studio > Explorer > ServerScriptService
	  Click the + next to ServerScriptService, add a "Script",
	  delete what's inside it, and paste ALL of this in.

	(The other file, RoboDigClient, goes in StarterPlayer > StarterPlayerScripts
	 as a "LocalScript". See HOW-TO-SET-UP.md.)

	What's in the game:
	  * You are a robot! (tap 🎨 to change colour)
	  * Dig blocks in the big Dig Pit (tap blocks, or hold the DIG button)
	  * A bag with 20 spaces for your stuff
	  * Make stuff: better drills, speed wheels, rocket boots, lamps, trees...
	  * Find eggs and hatch LOADS of animals (32 kinds!)
	  * Build enclosures (pens) at your base and put your animals in them
	  * Everything saves (when saving is switched on)
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")
local Lighting = game:GetService("Lighting")
local Debris = game:GetService("Debris")

------------------------------------------------------------------------
-- SETTINGS (you can change these numbers!)
------------------------------------------------------------------------
-- Never change SAVE_NAME after people have played, or their stuff will
-- look like it disappeared.
local SAVE_NAME = "RoboDigWorld_v1"

local BAG_SIZE = 20        -- spaces in the bag
local STACK_MAX = 99       -- how many of one thing fit in one space
local MAX_FOLLOWERS = 3    -- animals that can follow you at once
local PEN_CAPACITY = 6     -- animals in each enclosure
local MAX_PENS = 4         -- enclosures per base
local MAX_DECOR = 12       -- decorations per base
local MAX_ANIMALS = 300    -- biggest animal collection

local BLOCK = 4            -- size of a dig block
local PIT_W = 14           -- pit is PIT_W x PIT_W blocks wide
local PIT_DEPTH = 8        -- layers deep
local BLOCK_RESPAWN = 45   -- seconds before a dug block grows back
local DIG_COOLDOWN = 0.2

local PLOT_COUNT = 8
local PLOT_RADIUS = 140
local PLOT_SIZE = 70
local PEN_SIZE = 16

------------------------------------------------------------------------
-- ITEMS (things that go in the bag)
------------------------------------------------------------------------
local ITEMS = {
	Dirt     = {name = "Dirt",          icon = "🟫", color = Color3.fromRGB(124, 84, 52)},
	Stone    = {name = "Stone",         icon = "🧱", color = Color3.fromRGB(130, 130, 138)},
	Coal     = {name = "Coal",          icon = "⚫", color = Color3.fromRGB(45, 45, 50)},
	Iron     = {name = "Iron",          icon = "🔩", color = Color3.fromRGB(205, 160, 130)},
	Gold     = {name = "Gold",          icon = "🟡", color = Color3.fromRGB(255, 200, 40)},
	Crystal  = {name = "Crystal",       icon = "💎", color = Color3.fromRGB(80, 220, 255)},
	Egg      = {name = "Animal Egg",    icon = "🥚", color = Color3.fromRGB(250, 235, 200), hatch = "normal"},
	SuperEgg = {name = "Super Egg",     icon = "🌟", color = Color3.fromRGB(255, 150, 230), hatch = "super"},
	Lamp     = {name = "Robo Lamp",     icon = "💡", color = Color3.fromRGB(255, 230, 120), place = true},
	Statue   = {name = "Robot Statue",  icon = "🤖", color = Color3.fromRGB(160, 160, 170), place = true},
	Tree     = {name = "Tree",          icon = "🌳", color = Color3.fromRGB(70, 160, 70), place = true},
	Flowers  = {name = "Flowers",       icon = "🌷", color = Color3.fromRGB(255, 120, 170), place = true},
	Fountain = {name = "Fountain",      icon = "⛲", color = Color3.fromRGB(90, 170, 255), place = true},
}

------------------------------------------------------------------------
-- DIG BLOCKS
------------------------------------------------------------------------
local BLOCKS = {
	Dirt    = {hits = 1, color = Color3.fromRGB(124, 84, 52),  material = Enum.Material.Ground},
	Stone   = {hits = 2, color = Color3.fromRGB(125, 125, 132), material = Enum.Material.Slate},
	Coal    = {hits = 2, color = Color3.fromRGB(45, 45, 50),   material = Enum.Material.Basalt},
	Iron    = {hits = 3, color = Color3.fromRGB(205, 160, 130), material = Enum.Material.Slate},
	Gold    = {hits = 4, color = Color3.fromRGB(255, 200, 40), material = Enum.Material.Foil, sparkle = true},
	Crystal = {hits = 6, color = Color3.fromRGB(80, 220, 255), material = Enum.Material.Glass, sparkle = true},
	Egg     = {hits = 2, color = Color3.fromRGB(250, 235, 200), material = Enum.Material.SmoothPlastic, egg = true},
}

-- What you find on each layer (top = 1, bottom = PIT_DEPTH). Deeper = better!
local function layerWeights(layer)
	if layer <= 2 then
		return {Dirt = 78, Stone = 12, Coal = 6, Egg = 4}
	elseif layer <= 4 then
		return {Dirt = 28, Stone = 44, Coal = 14, Iron = 9, Egg = 5}
	elseif layer <= 6 then
		return {Stone = 52, Coal = 12, Iron = 18, Gold = 10, Egg = 6, Crystal = 2}
	else
		return {Stone = 46, Iron = 17, Gold = 16, Crystal = 11, Egg = 10}
	end
end

------------------------------------------------------------------------
-- THINGS YOU CAN MAKE
------------------------------------------------------------------------
local RECIPES = {
	{id = "Pen",          name = "Animal Enclosure",  icon = "🏡", kind = "pen",
		desc = "A fenced home at your base for 6 animals.",  needs = {{"Dirt", 6}, {"Stone", 6}}},
	{id = "Egg",          name = "Animal Egg",        icon = "🥚", kind = "item", give = "Egg",
		desc = "Hatch it to get a new animal!",            needs = {{"Dirt", 8}, {"Stone", 4}}},
	{id = "IronDrill",    name = "Iron Drill",        icon = "⛏️", kind = "drill", level = 2,
		desc = "Dig 2x stronger!",                         needs = {{"Iron", 4}, {"Coal", 3}}},
	{id = "GoldDrill",    name = "Gold Drill",        icon = "⛏️", kind = "drill", level = 3,
		desc = "Dig 3x stronger!",                         needs = {{"Gold", 4}, {"Iron", 4}}},
	{id = "CrystalDrill", name = "Crystal Mega Drill", icon = "💎", kind = "drill", level = 5,
		desc = "Dig SUPER strong!",                        needs = {{"Crystal", 3}, {"Gold", 3}}},
	{id = "Wheels",       name = "Speed Wheels",      icon = "⚙️", kind = "speed",
		desc = "Zoom around much faster.",                 needs = {{"Iron", 4}, {"Coal", 4}}},
	{id = "Boots",        name = "Rocket Boots",      icon = "🚀", kind = "jump",
		desc = "Jump really high!",                        needs = {{"Gold", 2}, {"Crystal", 1}}},
	{id = "SuperEgg",     name = "Super Egg",         icon = "🌟", kind = "item", give = "SuperEgg",
		desc = "Only hatches Rare, Epic or Legendary!",     needs = {{"Crystal", 2}, {"Gold", 2}}},
	{id = "Lamp",         name = "Robo Lamp",         icon = "💡", kind = "item", give = "Lamp",
		desc = "A glowing lamp for your base.",            needs = {{"Coal", 2}, {"Iron", 1}}},
	{id = "Tree",         name = "Tree",              icon = "🌳", kind = "item", give = "Tree",
		desc = "A big leafy tree for your base.",          needs = {{"Dirt", 8}}},
	{id = "Flowers",      name = "Flowers",           icon = "🌷", kind = "item", give = "Flowers",
		desc = "Pretty flowers for your base.",            needs = {{"Dirt", 4}, {"Stone", 1}}},
	{id = "Statue",       name = "Robot Statue",      icon = "🤖", kind = "item", give = "Statue",
		desc = "A statue of a cool robot.",                needs = {{"Stone", 8}, {"Gold", 1}}},
	{id = "Fountain",     name = "Fountain",          icon = "⛲", kind = "item", give = "Fountain",
		desc = "A splashy fountain for your base.",        needs = {{"Stone", 10}, {"Crystal", 1}}},
}
local RECIPE_BY_ID = {}
for _, r in ipairs(RECIPES) do RECIPE_BY_ID[r.id] = r end

------------------------------------------------------------------------
-- ANIMALS!
------------------------------------------------------------------------
local RARITIES = {
	{id = "Common",    color = Color3.fromRGB(215, 215, 215)},
	{id = "Uncommon",  color = Color3.fromRGB(90, 220, 90)},
	{id = "Rare",      color = Color3.fromRGB(70, 150, 255)},
	{id = "Epic",      color = Color3.fromRGB(190, 90, 255)},
	{id = "Legendary", color = Color3.fromRGB(255, 200, 40)},
}
local RARITY_COLOR = {}
for _, r in ipairs(RARITIES) do RARITY_COLOR[r.id] = r.color end

local EGG_ODDS = {
	normal = {Common = 55, Uncommon = 28, Rare = 12, Epic = 4.5, Legendary = 0.5},
	super  = {Rare = 55, Epic = 35, Legendary = 10},
}

local function rgb(r, g, b) return Color3.fromRGB(r, g, b) end
local WHITE, BLACK = rgb(245, 245, 245), rgb(30, 30, 30)

-- look options:
--  c = main colour, c2 = second colour, s = size, legs = 4/2/0,
--  ears = pointy/round/long/flop/big, tail = short/long/fluffy/big,
--  snout, beak, trunk, horn, horns, mane, comb, wings = small/big,
--  shell, neck, stripes, spots, belly, robot, glow, sparkle, long, bodyMat
local ANIMALS = {
	-- Common
	{id = "Dog",      icon = "🐶", rarity = "Common", look = {c = rgb(190, 140, 90), c2 = rgb(240, 220, 190), ears = "flop", tail = "short", snout = true}},
	{id = "Cat",      icon = "🐱", rarity = "Common", look = {c = rgb(255, 165, 80), c2 = WHITE, s = 0.8, ears = "pointy", tail = "long"}},
	{id = "Bunny",    icon = "🐰", rarity = "Common", look = {c = WHITE, c2 = rgb(255, 180, 200), s = 0.7, ears = "long", tail = "fluffy", legH = 0.5}},
	{id = "Pig",      icon = "🐷", rarity = "Common", look = {c = rgb(255, 175, 195), c2 = rgb(240, 130, 160), ears = "pointy", tail = "short", snout = true, legH = 0.6}},
	{id = "Cow",      icon = "🐮", rarity = "Common", look = {c = WHITE, c2 = BLACK, s = 1.4, ears = "flop", tail = "long", spots = true, horns = true, snout = true}},
	{id = "Sheep",    icon = "🐑", rarity = "Common", look = {c = WHITE, c2 = rgb(70, 70, 75), headC = rgb(70, 70, 75), s = 1.1, ears = "flop", tail = "short", bodyMat = Enum.Material.Fabric, legC = rgb(70, 70, 75)}},
	{id = "Chicken",  icon = "🐔", rarity = "Common", look = {c = WHITE, c2 = WHITE, s = 0.6, legs = 2, beak = true, wings = "small", comb = true}},
	{id = "Duck",     icon = "🦆", rarity = "Common", look = {c = rgb(255, 230, 80), c2 = rgb(255, 210, 60), s = 0.6, legs = 2, beak = true, wings = "small"}},
	{id = "Mouse",    icon = "🐭", rarity = "Common", look = {c = rgb(160, 160, 170), c2 = rgb(255, 180, 200), s = 0.5, ears = "round", tail = "long", legH = 0.4}},
	{id = "Frog",     icon = "🐸", rarity = "Common", look = {c = rgb(90, 200, 80), c2 = rgb(200, 240, 150), s = 0.7, legs = 0, bigEyes = true, belly = true}},
	-- Uncommon
	{id = "Fox",      icon = "🦊", rarity = "Uncommon", look = {c = rgb(240, 120, 40), c2 = WHITE, s = 0.9, ears = "pointy", tail = "fluffy", snout = true}},
	{id = "Panda",    icon = "🐼", rarity = "Uncommon", look = {c = WHITE, c2 = BLACK, s = 1.3, ears = "round", legC = BLACK, tail = "short"}},
	{id = "Penguin",  icon = "🐧", rarity = "Uncommon", look = {c = rgb(40, 40, 50), c2 = WHITE, s = 0.8, legs = 2, beak = true, wings = "small", belly = true}},
	{id = "Koala",    icon = "🐨", rarity = "Uncommon", look = {c = rgb(150, 150, 160), c2 = WHITE, s = 0.8, ears = "round", tail = "none", snout = true}},
	{id = "Monkey",   icon = "🐵", rarity = "Uncommon", look = {c = rgb(130, 85, 50), c2 = rgb(230, 190, 150), s = 0.8, ears = "round", tail = "long", snout = true}},
	{id = "Owl",      icon = "🦉", rarity = "Uncommon", look = {c = rgb(140, 100, 60), c2 = rgb(230, 200, 150), s = 0.7, legs = 2, beak = true, wings = "small", bigEyes = true, belly = true}},
	{id = "Turtle",   icon = "🐢", rarity = "Uncommon", look = {c = rgb(110, 190, 90), c2 = rgb(120, 80, 40), s = 0.9, shell = true, legH = 0.4, tail = "short"}},
	{id = "Horse",    icon = "🐴", rarity = "Uncommon", look = {c = rgb(140, 90, 50), c2 = rgb(60, 40, 25), s = 1.5, ears = "pointy", tail = "long", mane = true, legH = 1.2, snout = true}},
	-- Rare
	{id = "Tiger",    icon = "🐯", rarity = "Rare", look = {c = rgb(250, 140, 40), c2 = BLACK, s = 1.4, ears = "round", tail = "long", stripes = true}},
	{id = "Lion",     icon = "🦁", rarity = "Rare", look = {c = rgb(230, 180, 90), c2 = rgb(150, 80, 30), s = 1.4, ears = "round", tail = "long", mane = true}},
	{id = "Elephant", icon = "🐘", rarity = "Rare", look = {c = rgb(150, 150, 160), c2 = rgb(150, 150, 160), s = 2.1, ears = "big", tail = "short", trunk = true, legH = 1}},
	{id = "Giraffe",  icon = "🦒", rarity = "Rare", look = {c = rgb(250, 200, 80), c2 = rgb(150, 90, 40), s = 1.4, ears = "pointy", tail = "long", neck = 3, spots = true, legH = 1.5}},
	{id = "Zebra",    icon = "🦓", rarity = "Rare", look = {c = WHITE, c2 = BLACK, s = 1.5, ears = "pointy", tail = "long", stripes = true, mane = true, legH = 1.2, snout = true}},
	{id = "PolarBear", name = "Polar Bear", icon = "🐻", rarity = "Rare", look = {c = WHITE, c2 = WHITE, s = 1.7, ears = "round", tail = "short", snout = true}},
	{id = "Crocodile", icon = "🐊", rarity = "Rare", look = {c = rgb(70, 130, 60), c2 = rgb(170, 200, 120), s = 1.2, long = true, legH = 0.35, tail = "big", snout = true}},
	{id = "Flamingo", icon = "🦩", rarity = "Rare", look = {c = rgb(255, 130, 180), c2 = rgb(255, 160, 200), s = 0.9, legs = 2, legH = 2, beak = true, wings = "small"}},
	-- Epic
	{id = "Unicorn",  icon = "🦄", rarity = "Epic", look = {c = WHITE, c2 = rgb(255, 120, 220), s = 1.5, ears = "pointy", tail = "long", mane = true, horn = true, legH = 1.2, glow = rgb(255, 150, 255)}},
	{id = "RoboDog",  name = "Robo Dog", icon = "🤖", rarity = "Epic", look = {c = rgb(170, 175, 190), c2 = rgb(60, 60, 70), ears = "pointy", tail = "short", robot = true, eyeC = rgb(255, 40, 40)}},
	{id = "RoboCat",  name = "Robo Cat", icon = "🤖", rarity = "Epic", look = {c = rgb(70, 140, 255), c2 = rgb(40, 40, 60), s = 0.85, ears = "pointy", tail = "long", robot = true, eyeC = rgb(80, 255, 120)}},
	{id = "Dragon",   icon = "🐉", rarity = "Epic", look = {c = rgb(60, 170, 80), c2 = rgb(250, 210, 80), s = 1.8, ears = "none", tail = "big", wings = "big", horns = true, long = true, snout = true}},
	-- Legendary
	{id = "GoldRoboDragon", name = "Golden Robo Dragon", icon = "🐲", rarity = "Legendary", look = {c = rgb(255, 200, 40), c2 = rgb(80, 80, 90), s = 2, tail = "big", wings = "big", horns = true, long = true, snout = true, robot = true, eyeC = rgb(0, 255, 255), glow = rgb(255, 220, 80), sparkle = true}},
	{id = "CrystalUnicorn", name = "Crystal Unicorn", icon = "💎", rarity = "Legendary", look = {c = rgb(150, 235, 255), c2 = rgb(220, 160, 255), s = 1.6, ears = "pointy", tail = "long", mane = true, horn = true, legH = 1.2, bodyMat = Enum.Material.Glass, glow = rgb(120, 230, 255), sparkle = true}},
	{id = "Phoenix",  icon = "🔥", rarity = "Legendary", look = {c = rgb(255, 90, 30), c2 = rgb(255, 210, 50), s = 1, legs = 2, beak = true, wings = "big", comb = true, glow = rgb(255, 120, 30), sparkle = true, bodyMat = Enum.Material.Neon}},
}
local ANIMAL_BY_ID = {}
local ANIMALS_BY_RARITY = {}
for _, a in ipairs(ANIMALS) do
	a.name = a.name or a.id
	ANIMAL_BY_ID[a.id] = a
	ANIMALS_BY_RARITY[a.rarity] = ANIMALS_BY_RARITY[a.rarity] or {}
	table.insert(ANIMALS_BY_RARITY[a.rarity], a)
end

local ROBOT_COLORS = {
	{"Silver", rgb(185, 190, 200)}, {"Blue", rgb(60, 130, 230)}, {"Red", rgb(220, 60, 60)},
	{"Green", rgb(60, 190, 90)}, {"Gold", rgb(240, 190, 50)}, {"Purple", rgb(150, 80, 220)},
	{"Orange", rgb(250, 140, 40)}, {"Black", rgb(50, 50, 60)}, {"Pink", rgb(255, 130, 200)},
}

------------------------------------------------------------------------
-- REMOTES (how the screen buttons talk to the server)
------------------------------------------------------------------------
local remotes = ReplicatedStorage:FindFirstChild("RoboDigRemotes")
if remotes then remotes:Destroy() end
remotes = Instance.new("Folder")
remotes.Name = "RoboDigRemotes"
local Action = Instance.new("RemoteEvent"); Action.Name = "Action"; Action.Parent = remotes
local Update = Instance.new("RemoteEvent"); Update.Name = "Update"; Update.Parent = remotes
local GetConfig = Instance.new("RemoteFunction"); GetConfig.Name = "GetConfig"; GetConfig.Parent = remotes
remotes.Parent = ReplicatedStorage

local function toast(player, text)
	Update:FireClient(player, "toast", text)
end

------------------------------------------------------------------------
-- HELPERS FOR BUILDING
------------------------------------------------------------------------
local function block(parent, size, cf, color, material, collide, shape)
	local p = Instance.new("Part")
	if shape then p.Shape = shape end
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.Anchored = true
	p.CanCollide = collide and true or false
	p.CanTouch = false
	p.CanQuery = collide and true or false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end

local function newModel(name)
	local m = Instance.new("Model")
	m.Name = name
	local root = block(m, Vector3.new(0.2, 0.2, 0.2), CFrame.new(), WHITE)
	root.Name = "Root"
	root.Transparency = 1
	m.PrimaryPart = root
	return m
end

local function billboard(parent, text, color, offsetY, width, maxDist)
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.new(0, width or 200, 0, 40)
	bb.StudsOffset = Vector3.new(0, offsetY or 3, 0)
	bb.MaxDistance = maxDist or 120
	bb.LightInfluence = 0
	local t = Instance.new("TextLabel")
	t.Name = "Label"
	t.Size = UDim2.new(1, 0, 1, 0)
	t.BackgroundTransparency = 1
	t.Text = text
	t.TextColor3 = color or WHITE
	t.TextStrokeTransparency = 0
	t.TextScaled = true
	t.Font = Enum.Font.FredokaOne
	t.Parent = bb
	bb.Parent = parent
	return bb
end

------------------------------------------------------------------------
-- THE WORLD
------------------------------------------------------------------------
local oldWorld = workspace:FindFirstChild("RoboDigWorld")
if oldWorld then oldWorld:Destroy() end
local worldRoot = Instance.new("Folder"); worldRoot.Name = "RoboDigWorld"; worldRoot.Parent = workspace
local worldFolder = Instance.new("Folder"); worldFolder.Name = "Ground"; worldFolder.Parent = worldRoot
local pitFolder = Instance.new("Folder"); pitFolder.Name = "DigPit"; pitFolder.Parent = worldRoot
local plotsFolder = Instance.new("Folder"); plotsFolder.Name = "Bases"; plotsFolder.Parent = worldRoot
local petsFolder = Instance.new("Folder"); petsFolder.Name = "Animals"; petsFolder.Parent = worldRoot

-- Hide the default Baseplate if there is one (we make our own ground)
local oldBase = workspace:FindFirstChild("Baseplate")
if oldBase and oldBase:IsA("BasePart") then
	oldBase.Transparency = 1
	oldBase.CanCollide = false
	oldBase.CanQuery = false
	oldBase.CFrame = CFrame.new(0, -500, 0)
end

local HALF_PIT = PIT_W * BLOCK / 2
local GROUND_HALF = 200
local GROUND_THICK = 40
local grassColor = rgb(95, 180, 80)

local function groundPiece(x1, x2, z1, z2)
	block(worldFolder,
		Vector3.new(x2 - x1, GROUND_THICK, z2 - z1),
		CFrame.new((x1 + x2) / 2, -GROUND_THICK / 2, (z1 + z2) / 2),
		grassColor, Enum.Material.Grass, true)
end
groundPiece(-GROUND_HALF, GROUND_HALF, -GROUND_HALF, -HALF_PIT)
groundPiece(-GROUND_HALF, GROUND_HALF, HALF_PIT, GROUND_HALF)
groundPiece(-GROUND_HALF, -HALF_PIT, -HALF_PIT, HALF_PIT)
groundPiece(HALF_PIT, GROUND_HALF, -HALF_PIT, HALF_PIT)
-- unbreakable floor at the bottom of the pit
block(worldFolder, Vector3.new(PIT_W * BLOCK, 2, PIT_W * BLOCK),
	CFrame.new(0, -PIT_DEPTH * BLOCK - 1, 0), rgb(40, 40, 45), Enum.Material.Basalt, true)
-- invisible walls round the edge of the world so nobody falls off
for _, w in ipairs({
	{Vector3.new(2 * GROUND_HALF, 60, 2), Vector3.new(0, 30, -GROUND_HALF)},
	{Vector3.new(2 * GROUND_HALF, 60, 2), Vector3.new(0, 30, GROUND_HALF)},
	{Vector3.new(2, 60, 2 * GROUND_HALF), Vector3.new(-GROUND_HALF, 30, 0)},
	{Vector3.new(2, 60, 2 * GROUND_HALF), Vector3.new(GROUND_HALF, 30, 0)},
}) do
	local wall = block(worldFolder, w[1], CFrame.new(w[2]), WHITE, Enum.Material.SmoothPlastic, true)
	wall.Transparency = 1
	wall.CanQuery = false
end

-- Dig pit sign
local pitSign = block(worldFolder, Vector3.new(1, 1, 1), CFrame.new(0, 14, 0), WHITE)
pitSign.Transparency = 1
pitSign.CanQuery = false
billboard(pitSign, "⛏️ DIG PIT ⛏️", rgb(255, 220, 80), 0, 300, 250)

-- Spawn point
local spawnPad = Instance.new("SpawnLocation")
spawnPad.Name = "RoboSpawn"
spawnPad.Size = Vector3.new(8, 1, 8)
spawnPad.CFrame = CFrame.new(0, 0.5, HALF_PIT + 14)
spawnPad.Anchored = true
spawnPad.Color = rgb(80, 200, 255)
spawnPad.Material = Enum.Material.Neon
spawnPad.Duration = 0
spawnPad.Neutral = true
spawnPad.Parent = worldFolder

-- Nice sunny day
Lighting.ClockTime = 14
Lighting.Brightness = 2

------------------------------------------------------------------------
-- THE DIG PIT
------------------------------------------------------------------------
local runtime = {}        -- [player] = {data=..., pets=..., plot=...}
local blockAt = {}        -- ["x,y,z"] = part
local hitBlock            -- defined further down

local function weightedPick(weights)
	local total = 0
	for _, w in pairs(weights) do total += w end
	local r = math.random() * total
	for k, w in pairs(weights) do
		r -= w
		if r <= 0 then return k end
	end
	local any
	for k in pairs(weights) do any = k end
	return any
end

local function blockCFrame(gx, gy, gz)
	return CFrame.new((gx - (PIT_W + 1) / 2) * BLOCK, -(gy - 0.5) * BLOCK, (gz - (PIT_W + 1) / 2) * BLOCK)
end

local function makeBlock(gx, gy, gz)
	local kind = weightedPick(layerWeights(gy))
	local info = BLOCKS[kind]
	local p = block(pitFolder, Vector3.new(BLOCK, BLOCK, BLOCK), blockCFrame(gx, gy, gz), info.color, info.material, true)
	p.Name = kind
	p:SetAttribute("Kind", kind)
	p:SetAttribute("HP", info.hits)
	p:SetAttribute("GX", gx)
	p:SetAttribute("GY", gy)
	p:SetAttribute("GZ", gz)
	if kind == "Crystal" then p.Transparency = 0.15 end
	if info.sparkle then
		local s = Instance.new("Sparkles")
		s.SparkleColor = info.color
		s.Parent = p
	end
	if info.egg then
		-- a little spotty egg sitting in the block
		block(p, Vector3.new(2.2, 2.2, 2.2), p.CFrame, rgb(255, 245, 225), Enum.Material.SmoothPlastic, false, Enum.PartType.Ball)
		p.Color = rgb(150, 105, 70)
		p.Transparency = 0.35
	end
	local click = Instance.new("ClickDetector")
	click.MaxActivationDistance = 32
	click.Parent = p
	click.MouseClick:Connect(function(player)
		hitBlock(player, p)
	end)
	blockAt[gx .. "," .. gy .. "," .. gz] = p
	return p
end

for gx = 1, PIT_W do
	for gy = 1, PIT_DEPTH do
		for gz = 1, PIT_W do
			makeBlock(gx, gy, gz)
		end
	end
end

local overlapParams = OverlapParams.new()
overlapParams.FilterType = Enum.RaycastFilterType.Exclude
overlapParams.FilterDescendantsInstances = {worldRoot}

local function respawnBlockLater(gx, gy, gz)
	task.delay(BLOCK_RESPAWN, function()
		while true do
			local key = gx .. "," .. gy .. "," .. gz
			if blockAt[key] then return end
			-- don't grow back inside someone!
			local inside = workspace:GetPartBoundsInBox(blockCFrame(gx, gy, gz), Vector3.new(BLOCK + 1, BLOCK + 1, BLOCK + 1), overlapParams)
			local blocked = false
			for _, part in ipairs(inside) do
				local model = part:FindFirstAncestorOfClass("Model")
				if model and model:FindFirstChildOfClass("Humanoid") then blocked = true break end
			end
			if not blocked then
				makeBlock(gx, gy, gz)
				return
			end
			task.wait(5)
		end
	end)
end

local function burst(position, color)
	local p = block(worldRoot, Vector3.new(0.2, 0.2, 0.2), CFrame.new(position), color)
	p.Transparency = 1
	local att = Instance.new("Attachment"); att.Parent = p
	local pe = Instance.new("ParticleEmitter")
	pe.Color = ColorSequence.new(color)
	pe.Size = NumberSequence.new(0.6, 0)
	pe.Speed = NumberRange.new(8, 16)
	pe.SpreadAngle = Vector2.new(180, 180)
	pe.Lifetime = NumberRange.new(0.4, 0.8)
	pe.Rate = 0
	pe.Parent = att
	pe:Emit(16)
	Debris:AddItem(p, 1.5)
end

------------------------------------------------------------------------
-- THE BAG (20 spaces)
------------------------------------------------------------------------
local function bagCount(data, id)
	local n = 0
	for _, s in ipairs(data.bag) do
		if s.id == id then n += s.n end
	end
	return n
end

local function bagCanAdd(data, id)
	for _, s in ipairs(data.bag) do
		if (s.id == id and s.n < STACK_MAX) or s.n <= 0 then return true end
	end
	return false
end

local function bagAdd(data, id, amount)
	local left = amount
	for _, s in ipairs(data.bag) do
		if left <= 0 then break end
		if s.id == id and s.n < STACK_MAX then
			local put = math.min(left, STACK_MAX - s.n)
			s.n += put
			left -= put
		end
	end
	for _, s in ipairs(data.bag) do
		if left <= 0 then break end
		if s.n <= 0 then
			local put = math.min(left, STACK_MAX)
			s.id = id
			s.n = put
			left -= put
		end
	end
	return amount - left
end

local function bagRemove(data, id, amount)
	local left = amount
	for i = #data.bag, 1, -1 do
		local s = data.bag[i]
		if left <= 0 then break end
		if s.id == id and s.n > 0 then
			local take = math.min(left, s.n)
			s.n -= take
			left -= take
			if s.n <= 0 then s.id = ""; s.n = 0 end
		end
	end
	return amount - left
end

------------------------------------------------------------------------
-- SAVING
------------------------------------------------------------------------
local store = nil
pcall(function()
	store = DataStoreService:GetDataStore(SAVE_NAME)
end)

local function defaultData()
	local bag = {}
	for i = 1, BAG_SIZE do bag[i] = {id = "", n = 0} end
	bag[1] = {id = "Egg", n = 2}   -- 2 free eggs to start!
	return {
		v = 1, bag = bag, animals = {}, nextId = 1,
		drill = 1, pens = 1, speed = false, jump = false,
		placed = {}, color = 1,
	}
end

-- Fill in anything missing WITHOUT throwing away anything that was saved.
local function fixData(d)
	if type(d) ~= "table" then return defaultData() end
	local def = defaultData()
	for k, v in pairs(def) do
		if d[k] == nil then d[k] = v end
	end
	if type(d.bag) ~= "table" then d.bag = def.bag end
	for i = 1, BAG_SIZE do
		local s = d.bag[i]
		if type(s) ~= "table" or type(s.id) ~= "string" or type(s.n) ~= "number" then
			d.bag[i] = {id = "", n = 0}
		end
	end
	if type(d.animals) ~= "table" then d.animals = {} end
	local biggest = 0
	for _, a in ipairs(d.animals) do
		if type(a.id) == "number" and a.id > biggest then biggest = a.id end
		if a.s ~= "follow" and a.s ~= "pen" and a.s ~= "rest" then a.s = "rest" end
	end
	if type(d.nextId) ~= "number" or d.nextId <= biggest then d.nextId = biggest + 1 end
	if type(d.placed) ~= "table" then d.placed = {} end
	if type(d.color) ~= "number" or not ROBOT_COLORS[d.color] then d.color = 1 end
	return d
end

local function loadData(player)
	if not store then return defaultData(), false, "nostore" end
	local key = "p_" .. player.UserId
	for _ = 1, 3 do
		local ok, result = pcall(function()
			return store:GetAsync(key)
		end)
		if ok then
			if result == nil then
				-- maybe there's a backup?
				local ok2, backup = pcall(function() return store:GetAsync(key .. "_backup") end)
				if ok2 and backup ~= nil then return fixData(backup), true, "backup" end
				return defaultData(), true, "new"
			end
			return fixData(result), true, "loaded"
		end
		warn("[RoboDig] Could not load save for " .. player.Name .. ": " .. tostring(result))
		task.wait(2)
	end
	-- We could NOT read the save. We must not save over it with an empty one!
	return defaultData(), false, "failed"
end

local function saveData(player, alsoBackup)
	local rt = runtime[player]
	if not rt or not rt.canSave or not store then return end
	local key = "p_" .. player.UserId
	local ok, err = pcall(function()
		store:SetAsync(key, rt.data)
	end)
	if not ok then warn("[RoboDig] Save failed for " .. player.Name .. ": " .. tostring(err)) end
	if alsoBackup and ok then
		pcall(function() store:SetAsync(key .. "_backup", rt.data) end)
	end
end

------------------------------------------------------------------------
-- SEND STATE TO THE PLAYER'S SCREEN
------------------------------------------------------------------------
local function sendState(player)
	local rt = runtime[player]
	if not rt then return end
	local d = rt.data
	local penCounts = {}
	for p = 1, d.pens do penCounts[p] = 0 end
	for _, a in ipairs(d.animals) do
		if a.s == "pen" and a.p and penCounts[a.p] then penCounts[a.p] += 1 end
	end
	Update:FireClient(player, "state", {
		bag = d.bag, animals = d.animals, drill = d.drill, pens = d.pens,
		speed = d.speed, jump = d.jump, placed = #d.placed, canSave = rt.canSave,
		penCounts = penCounts, hasPlot = rt.plot ~= nil, color = ROBOT_COLORS[d.color][1],
	})
end

------------------------------------------------------------------------
-- BUILDING ANIMALS
------------------------------------------------------------------------
local function apart(m, size, cf, color, mat, shape)
	local p = block(m, size, cf, color, mat, false, shape)
	p.CastShadow = true
	return p
end

local function buildAnimal(def)
	local L = def.look
	local s = L.s or 1
	local c, c2 = L.c, L.c2 or L.c
	local mat = L.robot and Enum.Material.Metal or Enum.Material.SmoothPlastic
	local bodyMat = L.bodyMat or mat
	local m = newModel(def.id)

	local legs = L.legs or 4
	local legH = (legs == 0) and 0 or (L.legH or 0.8) * s
	local bw, bh, bd = 1.4 * s, 1.1 * s, (L.long and 3.4 or 2) * s
	if legs == 2 then bw, bh, bd = 1.2 * s, 1.4 * s, 1.2 * s end
	if legs == 0 then bw, bh, bd = 1.6 * s, 1 * s, 1.6 * s end
	local bodyY = legH + bh / 2
	local body = apart(m, Vector3.new(bw, bh, bd), CFrame.new(0, bodyY, 0), c, bodyMat)

	-- legs
	if legs == 4 then
		local lw = 0.35 * s
		for _, x in ipairs({-bw / 2 + lw / 2 + 0.05 * s, bw / 2 - lw / 2 - 0.05 * s}) do
			for _, z in ipairs({-bd / 2 + lw / 2 + 0.1 * s, bd / 2 - lw / 2 - 0.1 * s}) do
				apart(m, Vector3.new(lw, legH, lw), CFrame.new(x, legH / 2, z), L.legC or c, mat)
			end
		end
	elseif legs == 2 then
		for _, x in ipairs({-0.3 * s, 0.3 * s}) do
			apart(m, Vector3.new(0.15 * s, legH, 0.15 * s), CFrame.new(x, legH / 2, 0), L.legC or rgb(255, 170, 40), mat)
		end
	end

	-- neck + head
	local hs = (legs == 2 and 0.8 or 0.9) * s
	local headY = legH + bh + hs * 0.1
	local headZ = -bd / 2 - hs * 0.25
	if legs == 2 then
		headY = legH + bh + hs / 2 - 0.05 * s
		headZ = -0.05 * s
	elseif legs == 0 then
		headY = legH + bh * 0.9
		headZ = -bd / 2 + hs * 0.2
	end
	if L.neck then
		local nl = L.neck * s * 0.5
		apart(m, Vector3.new(0.45 * s, nl + 0.4 * s, 0.45 * s), CFrame.new(0, legH + bh + nl / 2 - 0.2 * s, -bd / 2 + 0.3 * s), c, mat)
		headY = legH + bh + nl
		headZ = -bd / 2 + 0.1 * s
	end
	local head = apart(m, Vector3.new(hs, hs, hs), CFrame.new(0, headY, headZ), L.headC or c, mat)
	local fz = headZ - hs / 2  -- front of the face

	-- eyes
	local eyeC = L.eyeC or rgb(15, 15, 15)
	local eyeMat = L.eyeC and Enum.Material.Neon or Enum.Material.SmoothPlastic
	local es = (L.bigEyes and 0.32 or 0.18) * s
	for _, x in ipairs({-hs * 0.25, hs * 0.25}) do
		if L.bigEyes then
			apart(m, Vector3.new(es * 1.3, es * 1.3, 0.08 * s), CFrame.new(x, headY + hs * 0.2, fz - 0.02 * s), WHITE, Enum.Material.SmoothPlastic)
			apart(m, Vector3.new(es * 0.6, es * 0.6, 0.08 * s), CFrame.new(x, headY + hs * 0.2, fz - 0.07 * s), eyeC, eyeMat)
		else
			apart(m, Vector3.new(es, es, 0.08 * s), CFrame.new(x, headY + hs * 0.15, fz - 0.03 * s), eyeC, eyeMat)
		end
	end

	-- nose / snout / beak / trunk
	if L.beak then
		apart(m, Vector3.new(0.3 * s, 0.2 * s, 0.4 * s), CFrame.new(0, headY - hs * 0.08, fz - 0.18 * s), rgb(255, 165, 30), Enum.Material.SmoothPlastic)
	elseif L.trunk then
		apart(m, Vector3.new(0.35 * s, hs * 1.1, 0.35 * s), CFrame.new(0, headY - hs * 0.5, fz - 0.17 * s), c, mat)
	elseif L.snout then
		apart(m, Vector3.new(hs * 0.5, hs * 0.38, 0.35 * s), CFrame.new(0, headY - hs * 0.18, fz - 0.15 * s), L.snoutC or c2, mat)
		apart(m, Vector3.new(0.16 * s, 0.12 * s, 0.06 * s), CFrame.new(0, headY - hs * 0.1, fz - 0.33 * s), rgb(20, 20, 20))
	elseif legs ~= 0 then
		apart(m, Vector3.new(0.14 * s, 0.11 * s, 0.06 * s), CFrame.new(0, headY - hs * 0.05, fz - 0.03 * s), rgb(30, 30, 30))
	end

	-- ears
	local ears = L.ears
	if ears == "pointy" then
		for _, sx in ipairs({-1, 1}) do
			apart(m, Vector3.new(0.25 * s, 0.4 * s, 0.14 * s),
				CFrame.new(sx * hs * 0.3, headY + hs / 2 + 0.15 * s, headZ + hs * 0.1) * CFrame.Angles(0, 0, -sx * 0.3), c, mat)
		end
	elseif ears == "round" then
		for _, sx in ipairs({-1, 1}) do
			apart(m, Vector3.new(0.38 * s, 0.38 * s, 0.38 * s), CFrame.new(sx * hs * 0.42, headY + hs * 0.45, headZ + hs * 0.1), c2, mat, Enum.PartType.Ball)
		end
	elseif ears == "long" then
		for _, sx in ipairs({-1, 1}) do
			apart(m, Vector3.new(0.22 * s, 0.9 * s, 0.12 * s), CFrame.new(sx * hs * 0.22, headY + hs / 2 + 0.42 * s, headZ + hs * 0.1), c, mat)
			apart(m, Vector3.new(0.12 * s, 0.7 * s, 0.05 * s), CFrame.new(sx * hs * 0.22, headY + hs / 2 + 0.42 * s, headZ + hs * 0.1 - 0.07 * s), c2, mat)
		end
	elseif ears == "flop" then
		for _, sx in ipairs({-1, 1}) do
			apart(m, Vector3.new(0.14 * s, hs * 0.65, hs * 0.4), CFrame.new(sx * (hs / 2 + 0.07 * s), headY - hs * 0.05, headZ + hs * 0.1), c2, mat)
		end
	elseif ears == "big" then
		for _, sx in ipairs({-1, 1}) do
			apart(m, Vector3.new(0.14 * s, hs * 1.1, hs * 0.95), CFrame.new(sx * (hs / 2 + 0.07 * s), headY, headZ + hs * 0.2), c, mat)
		end
	end

	-- horn(s), mane, comb
	if L.horn then
		apart(m, Vector3.new(0.16 * s, 0.75 * s, 0.16 * s),
			CFrame.new(0, headY + hs / 2 + 0.3 * s, headZ - hs * 0.2) * CFrame.Angles(-0.45, 0, 0), rgb(255, 215, 80), Enum.Material.Neon)
	end
	if L.horns then
		for _, sx in ipairs({-1, 1}) do
			apart(m, Vector3.new(0.14 * s, 0.45 * s, 0.14 * s),
				CFrame.new(sx * hs * 0.3, headY + hs / 2 + 0.18 * s, headZ + hs * 0.2) * CFrame.Angles(0.4, 0, -sx * 0.35), rgb(245, 240, 220), mat)
		end
	end
	if L.mane then
		apart(m, Vector3.new(hs * 1.3, hs * 1.3, hs * 0.45), CFrame.new(0, headY + hs * 0.05, headZ + hs * 0.4), c2, mat)
	end
	if L.comb then
		apart(m, Vector3.new(0.1 * s, 0.28 * s, 0.4 * s), CFrame.new(0, headY + hs / 2 + 0.12 * s, headZ), rgb(230, 40, 40), mat)
	end

	-- tail
	local tail = L.tail
	if tail == "short" then
		apart(m, Vector3.new(0.25 * s, 0.25 * s, 0.3 * s), CFrame.new(0, bodyY + bh * 0.2, bd / 2 + 0.12 * s), c, mat)
	elseif tail == "long" then
		apart(m, Vector3.new(0.15 * s, 0.15 * s, 1.1 * s),
			CFrame.new(0, bodyY + bh * 0.35, bd / 2 + 0.45 * s) * CFrame.Angles(0.6, 0, 0), L.tailC or c, mat)
	elseif tail == "fluffy" then
		apart(m, Vector3.new(0.6 * s, 0.6 * s, 0.6 * s), CFrame.new(0, bodyY + bh * 0.15, bd / 2 + 0.22 * s), c2, mat, Enum.PartType.Ball)
	elseif tail == "big" then
		apart(m, Vector3.new(bw * 0.55, bh * 0.45, bd * 0.6), CFrame.new(0, bodyY - bh * 0.15, bd / 2 + bd * 0.28), c, mat)
	end

	-- wings
	if L.wings == "small" then
		for _, sx in ipairs({-1, 1}) do
			apart(m, Vector3.new(0.12 * s, bh * 0.75, bd * 0.8),
				CFrame.new(sx * (bw / 2 + 0.06 * s), bodyY + 0.05 * s, 0.05 * s) * CFrame.Angles(0, 0, sx * 0.15), L.wingC or c2, mat)
		end
	elseif L.wings == "big" then
		for _, sx in ipairs({-1, 1}) do
			apart(m, Vector3.new(0.12 * s, bh * 1.4, bd * 0.7),
				CFrame.new(sx * (bw / 2 + bh * 0.55), bodyY + bh * 0.45, 0) * CFrame.Angles(0, 0, -sx * 1.0), L.wingC or c2, mat)
		end
	end

	-- shell, stripes, spots, belly
	if L.shell then
		local sz = bw * 1.25
		apart(m, Vector3.new(sz, sz, sz), CFrame.new(0, bodyY + bh * 0.25, 0), c2, Enum.Material.Slate, Enum.PartType.Ball)
	end
	if L.stripes then
		for _, k in ipairs({-0.3, 0, 0.3}) do
			apart(m, Vector3.new(bw + 0.04, bh + 0.04, 0.16 * s), CFrame.new(0, bodyY, k * bd), c2, mat)
		end
	end
	if L.spots then
		local spots = {
			{Vector3.new(0.05, 0.35, 0.45), Vector3.new(bw / 2, 0.1, -0.25)},
			{Vector3.new(0.05, 0.3, 0.35), Vector3.new(bw / 2, -0.15, 0.4)},
			{Vector3.new(0.05, 0.35, 0.4), Vector3.new(-bw / 2, 0, 0.1)},
			{Vector3.new(0.05, 0.25, 0.3), Vector3.new(-bw / 2, 0.15, -0.45)},
			{Vector3.new(0.4, 0.05, 0.4), Vector3.new(0.1, bh / 2, 0.2)},
		}
		for _, sp in ipairs(spots) do
			local off = sp[2]
			apart(m, sp[1] * s + Vector3.new(0.02, 0.02, 0.02),
				CFrame.new(off.X, bodyY + off.Y * s, off.Z * s * (bd / (2 * s))), c2, mat)
		end
	end
	if L.belly then
		apart(m, Vector3.new(bw * 0.7, bh * 0.7, 0.08 * s), CFrame.new(0, bodyY - bh * 0.05, -bd / 2 - 0.03 * s), c2, mat)
	end

	-- robot bits
	if L.robot then
		apart(m, Vector3.new(0.08 * s, 0.5 * s, 0.08 * s), CFrame.new(0, headY + hs / 2 + 0.25 * s, headZ + hs * 0.2), rgb(60, 60, 70), Enum.Material.Metal)
		apart(m, Vector3.new(0.22 * s, 0.22 * s, 0.22 * s), CFrame.new(0, headY + hs / 2 + 0.55 * s, headZ + hs * 0.2), L.eyeC or rgb(255, 50, 50), Enum.Material.Neon, Enum.PartType.Ball)
		apart(m, Vector3.new(bw * 0.5, bh * 0.4, 0.06 * s), CFrame.new(bw / 2 + 0.02, bodyY, 0) * CFrame.Angles(0, math.rad(90), 0), L.eyeC or rgb(255, 50, 50), Enum.Material.Neon)
	end

	-- glow + sparkles
	if L.glow then
		local light = Instance.new("PointLight")
		light.Color = L.glow
		light.Range = 10
		light.Brightness = 2
		light.Parent = body
	end
	if L.sparkle then
		local sp = Instance.new("Sparkles")
		sp.SparkleColor = L.glow or c
		sp.Parent = body
	end

	-- name tag
	local tag = billboard(head, def.icon .. " " .. def.name, RARITY_COLOR[def.rarity], hs / 2 + 1.2, 140, 60)
	tag.Size = UDim2.new(0, 140, 0, 26)

	return m
end

------------------------------------------------------------------------
-- BASES (plots), ENCLOSURES and DECORATIONS
------------------------------------------------------------------------
local plotOwner = {}       -- [index] = player
local plotFolders = {}
local penLabels = {}       -- [plotIndex][penIndex] = TextLabel
local PEN_OFFSETS = {
	Vector3.new(-11, 0, -11), Vector3.new(11, 0, -11),
	Vector3.new(-11, 0, 11), Vector3.new(11, 0, 11),
}

local function plotCenter(i)
	local a = math.rad((i - 1) * (360 / PLOT_COUNT))
	return Vector3.new(math.cos(a) * PLOT_RADIUS, 0, math.sin(a) * PLOT_RADIUS)
end

local function penCenter(plot, p)
	return plotCenter(plot) + PEN_OFFSETS[p]
end

local function fenceSegment(folder, a, b, color)
	local len = (b - a).Magnitude
	if len < 0.1 then return end
	for _, h in ipairs({1.1, 2.3}) do
		local up = Vector3.new(0, h, 0)
		block(folder, Vector3.new(0.3, 0.35, len), CFrame.lookAt((a + b) / 2 + up, b + up), color, Enum.Material.Wood, true)
	end
	for _, pnt in ipairs({a, b}) do
		block(folder, Vector3.new(0.6, 3, 0.6), CFrame.new(pnt + Vector3.new(0, 1.5, 0)), color, Enum.Material.Wood, true)
	end
end

local function buildPen(folder, plotIndex, p)
	local c = penCenter(plotIndex, p)
	local pc = plotCenter(plotIndex)
	local h = PEN_SIZE / 2
	block(folder, Vector3.new(PEN_SIZE, 0.2, PEN_SIZE), CFrame.new(c + Vector3.new(0, 0.2, 0)), rgb(120, 200, 90), Enum.Material.Grass, true)
	local corners = {
		c + Vector3.new(-h, 0, -h), c + Vector3.new(h, 0, -h),
		c + Vector3.new(h, 0, h), c + Vector3.new(-h, 0, h),
	}
	-- the gate goes on the side nearest the middle of the base
	local gateSide, best = 1, math.huge
	for side = 1, 4 do
		local mid = (corners[side] + corners[side % 4 + 1]) / 2
		local dist = (mid - pc).Magnitude
		if dist < best - 0.01 then best = dist; gateSide = side end
	end
	local fenceColor = rgb(160, 110, 60)
	for side = 1, 4 do
		local a, b = corners[side], corners[side % 4 + 1]
		if side == gateSide then
			local dir = (b - a).Unit
			local mid = (a + b) / 2
			fenceSegment(folder, a, mid - dir * 2.5, fenceColor)
			fenceSegment(folder, mid + dir * 2.5, b, fenceColor)
		else
			fenceSegment(folder, a, b, fenceColor)
		end
	end
	-- water trough + food bowl so it looks like a home
	block(folder, Vector3.new(3, 0.8, 1.2), CFrame.new(c + Vector3.new(h - 2.2, 0.7, h - 1.5)), rgb(110, 80, 50), Enum.Material.Wood, true)
	block(folder, Vector3.new(2.6, 0.2, 0.9), CFrame.new(c + Vector3.new(h - 2.2, 1.05, h - 1.5)), rgb(80, 170, 255), Enum.Material.Glass, false)

	local labelPart = block(folder, Vector3.new(0.2, 0.2, 0.2), CFrame.new(c + Vector3.new(0, 6, 0)), WHITE)
	labelPart.Transparency = 1
	local bb = billboard(labelPart, "🏡 Pen " .. p, WHITE, 0, 160, 120)
	penLabels[plotIndex] = penLabels[plotIndex] or {}
	penLabels[plotIndex][p] = bb.Label
end

local DECOR = {}
DECOR.Lamp = function()
	local m = newModel("Lamp")
	block(m, Vector3.new(2, 0.6, 2), CFrame.new(0, 0.3, 0), rgb(70, 70, 80), Enum.Material.Metal, true)
	block(m, Vector3.new(0.6, 6, 0.6), CFrame.new(0, 3, 0), rgb(150, 155, 165), Enum.Material.Metal, true)
	local bulb = block(m, Vector3.new(1.8, 1.8, 1.8), CFrame.new(0, 6.8, 0), rgb(255, 230, 120), Enum.Material.Neon, false, Enum.PartType.Ball)
	local light = Instance.new("PointLight"); light.Range = 20; light.Brightness = 2; light.Color = rgb(255, 220, 150); light.Parent = bulb
	return m
end
DECOR.Statue = function()
	local m = newModel("Statue")
	local stone = rgb(170, 170, 178)
	block(m, Vector3.new(4, 1, 4), CFrame.new(0, 0.5, 0), rgb(120, 120, 128), Enum.Material.Slate, true)
	block(m, Vector3.new(0.9, 2.4, 0.9), CFrame.new(-0.6, 2.2, 0), stone, Enum.Material.Slate, true)
	block(m, Vector3.new(0.9, 2.4, 0.9), CFrame.new(0.6, 2.2, 0), stone, Enum.Material.Slate, true)
	block(m, Vector3.new(2.6, 2.6, 1.6), CFrame.new(0, 4.7, 0), stone, Enum.Material.Slate, true)
	block(m, Vector3.new(0.7, 2.2, 0.7), CFrame.new(-1.7, 4.8, 0) * CFrame.Angles(0, 0, 0.3), stone, Enum.Material.Slate, true)
	block(m, Vector3.new(0.7, 2.2, 0.7), CFrame.new(1.7, 5.2, 0) * CFrame.Angles(0, 0, -2.6), stone, Enum.Material.Slate, true)
	block(m, Vector3.new(2, 1.8, 1.8), CFrame.new(0, 6.9, 0), stone, Enum.Material.Slate, true)
	block(m, Vector3.new(0.4, 0.3, 0.1), CFrame.new(-0.45, 7, -0.92), rgb(255, 200, 40), Enum.Material.Neon, false)
	block(m, Vector3.new(0.4, 0.3, 0.1), CFrame.new(0.45, 7, -0.92), rgb(255, 200, 40), Enum.Material.Neon, false)
	block(m, Vector3.new(0.15, 1, 0.15), CFrame.new(0, 8.3, 0), stone, Enum.Material.Slate, false)
	block(m, Vector3.new(0.4, 0.4, 0.4), CFrame.new(0, 8.9, 0), rgb(255, 200, 40), Enum.Material.Neon, false, Enum.PartType.Ball)
	return m
end
DECOR.Tree = function()
	local m = newModel("Tree")
	block(m, Vector3.new(1.4, 6, 1.4), CFrame.new(0, 3, 0), rgb(110, 75, 45), Enum.Material.Wood, true)
	block(m, Vector3.new(6, 6, 6), CFrame.new(0, 7, 0), rgb(70, 170, 70), Enum.Material.Grass, true, Enum.PartType.Ball)
	block(m, Vector3.new(4, 4, 4), CFrame.new(1.8, 9, 0.6), rgb(85, 190, 80), Enum.Material.Grass, true, Enum.PartType.Ball)
	block(m, Vector3.new(4, 4, 4), CFrame.new(-1.6, 8.5, -0.8), rgb(60, 155, 65), Enum.Material.Grass, true, Enum.PartType.Ball)
	block(m, Vector3.new(0.7, 0.7, 0.7), CFrame.new(1.2, 6.2, -2.7), rgb(230, 40, 40), Enum.Material.SmoothPlastic, false, Enum.PartType.Ball)
	block(m, Vector3.new(0.7, 0.7, 0.7), CFrame.new(-2.5, 7.5, -1.2), rgb(230, 40, 40), Enum.Material.SmoothPlastic, false, Enum.PartType.Ball)
	return m
end
DECOR.Flowers = function()
	local m = newModel("Flowers")
	block(m, Vector3.new(4, 0.3, 4), CFrame.new(0, 0.15, 0), rgb(110, 75, 45), Enum.Material.Ground, true)
	local colors = {rgb(255, 80, 120), rgb(255, 220, 60), rgb(170, 100, 255), rgb(255, 140, 40), rgb(80, 180, 255)}
	for i = 1, 7 do
		local a = i * 0.9
		local r = (i % 3) * 0.6 + 0.3
		local x, z = math.cos(a) * r, math.sin(a) * r
		local h = 1 + (i % 2) * 0.5
		block(m, Vector3.new(0.15, h, 0.15), CFrame.new(x, 0.3 + h / 2, z), rgb(60, 160, 60), Enum.Material.Grass, false)
		block(m, Vector3.new(0.7, 0.7, 0.7), CFrame.new(x, 0.3 + h + 0.2, z), colors[(i - 1) % #colors + 1], Enum.Material.SmoothPlastic, false, Enum.PartType.Ball)
	end
	return m
end
DECOR.Fountain = function()
	local m = newModel("Fountain")
	local up = CFrame.Angles(0, 0, math.rad(90))
	block(m, Vector3.new(1.2, 7, 7), CFrame.new(0, 0.6, 0) * up, rgb(170, 170, 178), Enum.Material.Slate, true, Enum.PartType.Cylinder)
	block(m, Vector3.new(0.3, 6, 6), CFrame.new(0, 1.15, 0) * up, rgb(80, 170, 255), Enum.Material.Glass, false, Enum.PartType.Cylinder)
	block(m, Vector3.new(3, 1, 1), CFrame.new(0, 2.5, 0) * up, rgb(170, 170, 178), Enum.Material.Slate, true, Enum.PartType.Cylinder)
	block(m, Vector3.new(0.5, 3, 3), CFrame.new(0, 4.1, 0) * up, rgb(170, 170, 178), Enum.Material.Slate, true, Enum.PartType.Cylinder)
	local top = block(m, Vector3.new(1.2, 1.2, 1.2), CFrame.new(0, 4.9, 0), rgb(120, 210, 255), Enum.Material.Neon, false, Enum.PartType.Ball)
	local att = Instance.new("Attachment"); att.Parent = top
	local pe = Instance.new("ParticleEmitter")
	pe.Color = ColorSequence.new(rgb(140, 210, 255))
	pe.Size = NumberSequence.new(0.35, 0.1)
	pe.Speed = NumberRange.new(6, 9)
	pe.SpreadAngle = Vector2.new(25, 25)
	pe.Acceleration = Vector3.new(0, -25, 0)
	pe.Lifetime = NumberRange.new(0.6, 0.9)
	pe.Rate = 40
	pe.EmissionDirection = Enum.NormalId.Top
	pe.Parent = att
	return m
end

local function updatePenLabels(player)
	local rt = runtime[player]
	if not rt or not rt.plot then return end
	local labels = penLabels[rt.plot]
	if not labels then return end
	local counts = {}
	for _, a in ipairs(rt.data.animals) do
		if a.s == "pen" and a.p then counts[a.p] = (counts[a.p] or 0) + 1 end
	end
	for p, label in pairs(labels) do
		if label.Parent then
			label.Text = "🏡 Pen " .. p .. "  (" .. (counts[p] or 0) .. "/" .. PEN_CAPACITY .. ")"
		end
	end
end

local function buildPlot(i)
	local folder = plotFolders[i]
	folder:ClearAllChildren()
	penLabels[i] = {}
	local center = plotCenter(i)
	local owner = plotOwner[i]
	local rt = owner and runtime[owner]

	block(folder, Vector3.new(PLOT_SIZE, 1, PLOT_SIZE), CFrame.new(center + Vector3.new(0, -0.4, 0)),
		rt and rgb(110, 195, 95) or rgb(150, 155, 150), Enum.Material.Grass, true)
	local padColor = rt and ROBOT_COLORS[rt.data.color][2] or rgb(200, 200, 200)
	local pad = block(folder, Vector3.new(0.2, 8, 8), CFrame.new(center + Vector3.new(0, 0.15, 0)) * CFrame.Angles(0, 0, math.rad(90)),
		padColor, Enum.Material.Neon, true, Enum.PartType.Cylinder)
	pad.Transparency = 0.3

	local signPart = block(folder, Vector3.new(0.2, 0.2, 0.2), CFrame.new(center + Vector3.new(0, 9, 0)), WHITE)
	signPart.Transparency = 1
	local text = rt and ("🤖 " .. owner.DisplayName .. "'s Base") or "Free Base"
	billboard(signPart, text, rt and rgb(255, 255, 255) or rgb(200, 200, 200), 0, 320, 300)

	if rt then
		for p = 1, math.min(rt.data.pens, MAX_PENS) do
			buildPen(folder, i, p)
		end
		for k, id in ipairs(rt.data.placed) do
			local builder = DECOR[id]
			if builder and k <= MAX_DECOR then
				local a = math.rad((k - 1) * (360 / MAX_DECOR) + 15)
				local pos = center + Vector3.new(math.cos(a) * 31, 0.1, math.sin(a) * 31)
				local m = builder()
				m:PivotTo(CFrame.lookAt(pos, Vector3.new(center.X, pos.Y, center.Z)))
				m.Parent = folder
			end
		end
		updatePenLabels(owner)
	end
end

for i = 1, PLOT_COUNT do
	local f = Instance.new("Folder")
	f.Name = "Base" .. i
	f.Parent = plotsFolder
	plotFolders[i] = f
	buildPlot(i)
end

------------------------------------------------------------------------
-- ANIMALS IN THE WORLD (following you, or living in pens)
------------------------------------------------------------------------
local function randomInPen(plot, p)
	local c = penCenter(plot, p)
	local r = PEN_SIZE / 2 - 2.5
	return Vector3.new(c.X + (math.random() * 2 - 1) * r, 0.3, c.Z + (math.random() * 2 - 1) * r)
end

local function refreshPets(player)
	local rt = runtime[player]
	if not rt then return end
	local want = {}
	for _, a in ipairs(rt.data.animals) do
		if a.s == "follow" or (a.s == "pen" and rt.plot and a.p) then
			want[a.id] = a
		end
	end
	for id, pet in pairs(rt.pets) do
		local a = want[id]
		if not a or a.s ~= pet.mode or a.p ~= pet.pen then
			pet.model:Destroy()
			rt.pets[id] = nil
		end
	end
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	for id, a in pairs(want) do
		if not rt.pets[id] then
			local def = ANIMAL_BY_ID[a.t]
			if def then
				local model = buildAnimal(def)
				local startPos
				if a.s == "pen" then
					startPos = randomInPen(rt.plot, a.p)
				elseif root then
					startPos = root.Position - Vector3.new(0, 3, 0)
				elseif rt.plot then
					startPos = plotCenter(rt.plot) + Vector3.new(0, 0.1, 0)
				else
					startPos = spawnPad.Position
				end
				model:PivotTo(CFrame.new(startPos))
				model.Parent = petsFolder
				rt.pets[id] = {model = model, mode = a.s, pen = a.p, pos = startPos,
					facing = Vector3.new(0, 0, -1), waitUntil = 0, target = nil, scale = def.look.s or 1}
			end
		end
	end
	local slot = 0
	for _, a in ipairs(rt.data.animals) do
		if a.s == "follow" and rt.pets[a.id] then
			slot += 1
			rt.pets[a.id].slot = slot
		end
	end
	updatePenLabels(player)
end

local FOLLOW_OFFSETS = {Vector3.new(-4, 0, 5), Vector3.new(4, 0, 5), Vector3.new(0, 0, 9)}
local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Include
rayParams.FilterDescendantsInstances = {pitFolder, worldFolder, plotsFolder}

local function flat(v) return Vector3.new(v.X, 0, v.Z) end

local function updatePets(player, rt, dt, now)
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	for _, pet in pairs(rt.pets) do
		local target, speed
		if pet.mode == "follow" then
			if root then
				local look = flat(root.CFrame.LookVector)
				if look.Magnitude < 0.01 then look = Vector3.new(0, 0, -1) end
				local cf = CFrame.lookAt(root.Position, root.Position + look)
				local want = (cf * CFrame.new(FOLLOW_OFFSETS[pet.slot or 1] or FOLLOW_OFFSETS[1])).Position
				local origin = Vector3.new(want.X, root.Position.Y + 2, want.Z)
				local hit = workspace:Raycast(origin, Vector3.new(0, -40, 0), rayParams)
				local groundY = hit and hit.Position.Y or (root.Position.Y - 3)
				target = Vector3.new(want.X, groundY, want.Z)
				local far = (target - pet.pos).Magnitude
				if far > 60 then pet.pos = target end
				speed = math.max(14, far * 2.5)
			end
		elseif pet.mode == "pen" and rt.plot and pet.pen then
			if not pet.target then
				if now > pet.waitUntil then pet.target = randomInPen(rt.plot, pet.pen) end
			end
			target = pet.target
			speed = 4
		end

		local moving = false
		if target then
			local diff = target - pet.pos
			local flatDiff = flat(diff)
			if flatDiff.Magnitude > 0.4 then
				local stepLen = math.min(flatDiff.Magnitude, speed * dt)
				local dir = flatDiff.Unit
				pet.pos = pet.pos + dir * stepLen
				pet.facing = dir
				moving = true
			elseif pet.mode == "pen" then
				pet.target = nil
				pet.waitUntil = now + 1 + math.random() * 4
			end
			-- smoothly go up/down to the ground
			pet.pos = Vector3.new(pet.pos.X, pet.pos.Y + (target.Y - pet.pos.Y) * math.min(1, dt * 10), pet.pos.Z)
			if pet.mode == "follow" and not moving and root then
				local toPlayer = flat(root.Position - pet.pos)
				if toPlayer.Magnitude > 0.5 then pet.facing = toPlayer.Unit end
			end
		end
		local bob = moving and math.abs(math.sin(now * 12)) * 0.45 * pet.scale or 0
		local p = pet.pos + Vector3.new(0, bob, 0)
		pet.model:PivotTo(CFrame.lookAt(p, p + pet.facing))
	end
end

local petTimer = 0
RunService.Heartbeat:Connect(function(dt)
	petTimer += dt
	if petTimer < 1 / 15 then return end
	local step = math.min(petTimer, 0.25)
	petTimer = 0
	local now = os.clock()
	for player, rt in pairs(runtime) do
		local ok, err = pcall(updatePets, player, rt, step, now)
		if not ok then warn("[RoboDig] pet error: " .. tostring(err)) end
	end
end)

------------------------------------------------------------------------
-- YOU ARE A ROBOT!
------------------------------------------------------------------------
local function robotify(char, colorIndex)
	local main = ROBOT_COLORS[colorIndex] and ROBOT_COLORS[colorIndex][2] or ROBOT_COLORS[1][2]
	local dark = rgb(60, 60, 72)
	for _, d in ipairs(char:GetChildren()) do
		if d:IsA("Accessory") or d:IsA("Clothing") or d:IsA("ShirtGraphic") or d:IsA("BodyColors") or d:GetAttribute("RoboBit") then
			d:Destroy()
		end
	end
	for _, p in ipairs(char:GetChildren()) do
		if p:IsA("BasePart") and p.Name ~= "HumanoidRootPart" then
			p.Material = Enum.Material.Metal
			local n = p.Name
			if n == "Head" or string.find(n, "Torso") then
				p.Color = main
			elseif string.find(n, "Hand") or string.find(n, "Foot") then
				p.Color = dark
			else
				p.Color = main:Lerp(Color3.new(1, 1, 1), 0.3)
			end
		end
	end
	local head = char:FindFirstChild("Head")
	if not head or not head:IsA("BasePart") then return end
	for _, d in ipairs(head:GetChildren()) do
		if d:IsA("Decal") then d:Destroy() end
	end
	local function bit(size, offset, color, mat, shape)
		local p = Instance.new("Part")
		if shape then p.Shape = shape end
		p.Size = size
		p.Color = color
		p.Material = mat
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.Massless = true
		p.Anchored = false
		p.CFrame = head.CFrame * offset
		p:SetAttribute("RoboBit", true)
		local w = Instance.new("WeldConstraint")
		w.Part0 = head
		w.Part1 = p
		w.Parent = p
		p.Parent = char
		return p
	end
	local hx, hy, hz = head.Size.X / 2, head.Size.Y / 2, head.Size.Z / 2
	bit(Vector3.new(hx * 1.6, hy * 0.6, 0.1), CFrame.new(0, hy * 0.15, -hz - 0.03), rgb(20, 22, 30), Enum.Material.SmoothPlastic)
	for _, x in ipairs({-0.45, 0.45}) do
		bit(Vector3.new(hx * 0.4, hy * 0.3, 0.1), CFrame.new(x * hx, hy * 0.15, -hz - 0.09), rgb(80, 230, 255), Enum.Material.Neon)
	end
	bit(Vector3.new(0.12, 0.8, 0.12), CFrame.new(0, hy + 0.4, 0), dark, Enum.Material.Metal)
	bit(Vector3.new(0.35, 0.35, 0.35), CFrame.new(0, hy + 0.85, 0), rgb(255, 60, 60), Enum.Material.Neon, Enum.PartType.Ball)
	-- bolts on the sides of the head
	for _, sx in ipairs({-1, 1}) do
		bit(Vector3.new(0.3, 0.3, 0.3), CFrame.new(sx * (hx + 0.1), 0, 0), dark, Enum.Material.Metal)
	end
end

local function applyUpgrades(player)
	local rt = runtime[player]
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if not rt or not hum then return end
	hum.WalkSpeed = rt.data.speed and 28 or 16
	hum.UseJumpPower = true
	hum.JumpPower = rt.data.jump and 85 or 50
end

local function teleport(player, where)
	local rt = runtime[player]
	local char = player.Character
	if not rt or not char or not char:FindFirstChild("HumanoidRootPart") then return end
	if where == "base" and rt.plot then
		local c = plotCenter(rt.plot)
		local pos = c + Vector3.new(0, 4, 0)
		char:PivotTo(CFrame.lookAt(pos, Vector3.new(0, pos.Y, 0)))
	elseif where == "pit" then
		local pos = Vector3.new(0, 4, HALF_PIT + 6)
		char:PivotTo(CFrame.lookAt(pos, Vector3.new(0, 4, 0)))
	end
end

------------------------------------------------------------------------
-- DIGGING
------------------------------------------------------------------------
hitBlock = function(player, part)
	local rt = runtime[player]
	if not rt or not part or part.Parent ~= pitFolder then return end
	local now = os.clock()
	if now - (rt.lastDig or 0) < DIG_COOLDOWN then return end
	rt.lastDig = now

	local kind = part:GetAttribute("Kind")
	local info = BLOCKS[kind]
	if not info then return end
	local hp = (part:GetAttribute("HP") or 1) - rt.data.drill
	if hp > 0 then
		part:SetAttribute("HP", hp)
		-- show cracks by getting a bit see-through and darker
		local frac = hp / info.hits
		part.Color = info.color:Lerp(Color3.new(0, 0, 0), (1 - frac) * 0.45)
		burst(part.Position, info.color)
		return
	end

	-- the block breaks!
	local drop = kind
	local gx, gy, gz = part:GetAttribute("GX"), part:GetAttribute("GY"), part:GetAttribute("GZ")
	blockAt[gx .. "," .. gy .. "," .. gz] = nil
	burst(part.Position, info.color)
	part:Destroy()
	respawnBlockLater(gx, gy, gz)

	local added = bagAdd(rt.data, drop, 1)
	if added > 0 then
		local item = ITEMS[drop]
		if drop == "Egg" then
			toast(player, "🥚 You found an ANIMAL EGG! Open 🎒 Bag to hatch it!")
		else
			toast(player, item.icon .. " +1 " .. item.name)
		end
	else
		toast(player, "🎒 Your bag is full! Make stuff or throw things away.")
	end
	sendState(player)
end

local function digNearest(player)
	local rt = runtime[player]
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not rt or not root then return end
	local feet = root.Position - Vector3.new(0, 3.5, 0)
	local look = flat(root.CFrame.LookVector)
	local best, bestScore = nil, math.huge
	for _, p in ipairs(pitFolder:GetChildren()) do
		if p:IsA("BasePart") then
			local d = p.Position - feet
			if d.Magnitude < 9 then
				-- like blocks under your feet and in front of you best
				local fd = flat(d)
				local facing = fd.Magnitude > 0.1 and look:Dot(fd.Unit) or 0
				local score = d.Magnitude - facing * 1.5
				if fd.Magnitude < 2.5 and d.Y < 0 then score -= 3 end
				if score < bestScore then best, bestScore = p, score end
			end
		end
	end
	if best then
		hitBlock(player, best)
	else
		local now = os.clock()
		if now - (rt.lastNoDigToast or 0) > 3 then
			rt.lastNoDigToast = now
			toast(player, "⛏️ Go to the Dig Pit to dig! Tap the ⛏️ Pit button.")
		end
	end
end

------------------------------------------------------------------------
-- ANIMAL HELPERS
------------------------------------------------------------------------
local function countFollowers(data)
	local n = 0
	for _, a in ipairs(data.animals) do
		if a.s == "follow" then n += 1 end
	end
	return n
end

local function firstPenWithSpace(rt)
	if not rt.plot then return nil end
	local counts = {}
	for _, a in ipairs(rt.data.animals) do
		if a.s == "pen" and a.p then counts[a.p] = (counts[a.p] or 0) + 1 end
	end
	for p = 1, rt.data.pens do
		if (counts[p] or 0) < PEN_CAPACITY then return p end
	end
	return nil
end

local function rollAnimal(eggKind)
	local rarity = weightedPick(EGG_ODDS[eggKind] or EGG_ODDS.normal)
	local list = ANIMALS_BY_RARITY[rarity] or ANIMALS_BY_RARITY.Common
	return list[math.random(1, #list)]
end

------------------------------------------------------------------------
-- WHAT THE BUTTONS DO
------------------------------------------------------------------------
local handlers = {}

handlers.Hello = function(player)
	sendState(player)
end

handlers.Dig = function(player)
	digNearest(player)
end

handlers.Teleport = function(player, rt, where)
	if where == "base" and not rt.plot then
		toast(player, "😢 All the bases are taken right now.")
		return
	end
	teleport(player, where)
end

handlers.Color = function(player, rt)
	rt.data.color = rt.data.color % #ROBOT_COLORS + 1
	if player.Character then robotify(player.Character, rt.data.color) end
	if rt.plot then buildPlot(rt.plot) end
	toast(player, "🎨 You are now a " .. ROBOT_COLORS[rt.data.color][1] .. " robot!")
	sendState(player)
end

handlers.Hatch = function(player, rt, slot)
	slot = tonumber(slot)
	local s = slot and rt.data.bag[slot]
	if not s or s.n <= 0 then return end
	local item = ITEMS[s.id]
	if not item or not item.hatch then return end
	if #rt.data.animals >= MAX_ANIMALS then
		toast(player, "😮 You have SO many animals! (" .. MAX_ANIMALS .. " is the most)")
		return
	end
	s.n -= 1
	if s.n <= 0 then s.id = ""; s.n = 0 end
	local def = rollAnimal(item.hatch)
	local a = {id = rt.data.nextId, t = def.id, s = "rest"}
	rt.data.nextId += 1
	local where = "is resting (see 🐾 Animals)"
	if countFollowers(rt.data) < MAX_FOLLOWERS then
		a.s = "follow"
		where = "is following you!"
	else
		local pen = firstPenWithSpace(rt)
		if pen then
			a.s = "pen"; a.p = pen
			where = "went to Pen " .. pen .. " at your base!"
		end
	end
	table.insert(rt.data.animals, a)
	refreshPets(player)
	sendState(player)
	Update:FireClient(player, "hatch", {t = def.id, where = where})
end

handlers.Place = function(player, rt, slot)
	slot = tonumber(slot)
	local s = slot and rt.data.bag[slot]
	if not s or s.n <= 0 then return end
	local item = ITEMS[s.id]
	if not item or not item.place then return end
	if not rt.plot then toast(player, "😢 You need a base to put things in.") return end
	if #rt.data.placed >= MAX_DECOR then
		toast(player, "🏠 Your base is full of decorations! Pick one up first.")
		return
	end
	local id = s.id
	s.n -= 1
	if s.n <= 0 then s.id = ""; s.n = 0 end
	table.insert(rt.data.placed, id)
	buildPlot(rt.plot)
	toast(player, item.icon .. " " .. item.name .. " is now at your base!")
	sendState(player)
end

handlers.PickUp = function(player, rt)
	local n = #rt.data.placed
	if n == 0 then toast(player, "There's nothing to pick up.") return end
	local id = rt.data.placed[n]
	if bagAdd(rt.data, id, 1) == 0 then
		toast(player, "🎒 Your bag is full!")
		return
	end
	table.remove(rt.data.placed, n)
	if rt.plot then buildPlot(rt.plot) end
	toast(player, "📦 Put the " .. ITEMS[id].name .. " back in your bag.")
	sendState(player)
end

handlers.Trash = function(player, rt, slot)
	slot = tonumber(slot)
	local s = slot and rt.data.bag[slot]
	if not s or s.n <= 0 then return end
	local name = ITEMS[s.id] and ITEMS[s.id].name or s.id
	s.id = ""; s.n = 0
	toast(player, "🗑️ Threw away the " .. name .. ".")
	sendState(player)
end

handlers.Swap = function(player, rt, a, b)
	a, b = tonumber(a), tonumber(b)
	local bag = rt.data.bag
	if not a or not b or not bag[a] or not bag[b] or a == b then return end
	bag[a], bag[b] = bag[b], bag[a]
	sendState(player)
end

handlers.Craft = function(player, rt, id)
	local r = RECIPE_BY_ID[id]
	if not r then return end
	local d = rt.data
	if r.kind == "drill" and d.drill >= r.level then
		toast(player, "✅ You already have this drill (or a better one)!") return
	elseif r.kind == "pen" then
		if not rt.plot then toast(player, "😢 You need a base for enclosures.") return end
		if d.pens >= MAX_PENS then toast(player, "🏡 You have the most enclosures you can have!") return end
	elseif r.kind == "speed" and d.speed then
		toast(player, "✅ You already have Speed Wheels!") return
	elseif r.kind == "jump" and d.jump then
		toast(player, "✅ You already have Rocket Boots!") return
	elseif r.kind == "item" and not bagCanAdd(d, r.give) then
		toast(player, "🎒 Your bag is full! Throw something away first.") return
	end
	local missing = {}
	for _, need in ipairs(r.needs) do
		local have = bagCount(d, need[1])
		if have < need[2] then
			table.insert(missing, (need[2] - have) .. " more " .. ITEMS[need[1]].name)
		end
	end
	if #missing > 0 then
		toast(player, "You need " .. table.concat(missing, " and ") .. ". Keep digging! ⛏️")
		return
	end
	for _, need in ipairs(r.needs) do bagRemove(d, need[1], need[2]) end

	if r.kind == "drill" then
		d.drill = r.level
	elseif r.kind == "pen" then
		d.pens += 1
		buildPlot(rt.plot)
		refreshPets(player)
	elseif r.kind == "speed" then
		d.speed = true
		applyUpgrades(player)
	elseif r.kind == "jump" then
		d.jump = true
		applyUpgrades(player)
	elseif r.kind == "item" then
		bagAdd(d, r.give, 1)
	end
	toast(player, "🔨 You made: " .. r.icon .. " " .. r.name .. "!")
	sendState(player)
end

handlers.Animal = function(player, rt, animalId, mode)
	animalId = tonumber(animalId)
	if mode ~= "follow" and mode ~= "pen" and mode ~= "rest" then return end
	local a
	for _, x in ipairs(rt.data.animals) do
		if x.id == animalId then a = x break end
	end
	if not a or a.s == mode then return end
	if mode == "follow" and countFollowers(rt.data) >= MAX_FOLLOWERS then
		toast(player, "Only " .. MAX_FOLLOWERS .. " animals can follow you. Send one to a pen or to rest first!")
		return
	end
	if mode == "pen" then
		local pen = firstPenWithSpace(rt)
		if not pen then
			toast(player, rt.plot and "🏡 Your enclosures are full! Make another one in 🔨 Make." or "😢 You need a base for enclosures.")
			return
		end
		a.p = pen
	else
		a.p = nil
	end
	a.s = mode
	refreshPets(player)
	sendState(player)
end

Action.OnServerEvent:Connect(function(player, kind, a1, a2)
	if type(kind) ~= "string" then return end
	local rt = runtime[player]
	local h = handlers[kind]
	if not rt or not h then return end
	local ok, err = pcall(h, player, rt, a1, a2)
	if not ok then warn("[RoboDig] " .. kind .. " error: " .. tostring(err)) end
end)

------------------------------------------------------------------------
-- CONFIG FOR THE SCREEN
------------------------------------------------------------------------
local CONFIG = {
	bagSize = BAG_SIZE, maxFollowers = MAX_FOLLOWERS, penCapacity = PEN_CAPACITY,
	maxPens = MAX_PENS, maxDecor = MAX_DECOR, items = ITEMS, recipes = RECIPES,
	rarities = RARITIES, animals = {}, animalCount = #ANIMALS,
}
for _, a in ipairs(ANIMALS) do
	CONFIG.animals[a.id] = {name = a.name, icon = a.icon, rarity = a.rarity}
end
GetConfig.OnServerInvoke = function()
	return CONFIG
end

------------------------------------------------------------------------
-- PLAYERS JOINING AND LEAVING
------------------------------------------------------------------------
local function onCharacter(player, char)
	local t0 = os.clock()
	while not runtime[player] and player.Parent and os.clock() - t0 < 30 do task.wait(0.2) end
	local rt = runtime[player]
	if not rt then return end
	local hum = char:WaitForChild("Humanoid", 10)
	char:WaitForChild("Head", 10)
	if not hum then return end
	task.wait(0.2)
	robotify(char, rt.data.color)
	applyUpgrades(player)
	if rt.plot then
		task.wait(0.2)
		teleport(player, "base")
	end
end

local function onPlayerAdded(player)
	player.CanLoadCharacterAppearance = false
	player.DevComputerMovementMode = Enum.DevComputerMovementMode.ClickToMove  -- click/tap to walk (keys still work)
	player.CharacterAdded:Connect(function(char) onCharacter(player, char) end)

	local data, canSave, how = loadData(player)
	if not player.Parent then return end

	local plot
	for i = 1, PLOT_COUNT do
		if not plotOwner[i] then plot = i break end
	end
	if plot then plotOwner[plot] = player end

	runtime[player] = {data = data, canSave = canSave, pets = {}, plot = plot}
	if plot then buildPlot(plot) end
	refreshPets(player)
	sendState(player)

	if player.Character then task.spawn(onCharacter, player, player.Character) end

	task.delay(2, function()
		if not player.Parent then return end
		if how == "new" or how == "nostore" or (how == "failed" and #data.animals == 0) then
			toast(player, "🤖 Welcome to Robo Dig World! You have 2 eggs in your 🎒 Bag — hatch them!")
		elseif how == "backup" then
			toast(player, "💾 We found your backup save. Welcome back!")
		else
			toast(player, "🤖 Welcome back! Your animals missed you! 🐾")
		end
		if not canSave then
			task.wait(4)
			toast(player, "⚠️ Saving is OFF right now, so today's stuff won't be kept. (Your old save is safe!)")
		end
	end)
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, p in ipairs(Players:GetPlayers()) do task.spawn(onPlayerAdded, p) end

Players.PlayerRemoving:Connect(function(player)
	local rt = runtime[player]
	if not rt then return end
	saveData(player, true)
	for _, pet in pairs(rt.pets) do pet.model:Destroy() end
	rt.pets = {}
	runtime[player] = nil
	if rt.plot and plotOwner[rt.plot] == player then
		plotOwner[rt.plot] = nil
		buildPlot(rt.plot)
	end
end)

-- save everyone every minute
task.spawn(function()
	while true do
		task.wait(60)
		for player in pairs(runtime) do
			task.spawn(saveData, player, false)
		end
	end
end)

-- save everyone when the server shuts down
game:BindToClose(function()
	local waiting = 0
	for player in pairs(runtime) do
		waiting += 1
		task.spawn(function()
			saveData(player, true)
			waiting -= 1
		end)
	end
	local t0 = os.clock()
	while waiting > 0 and os.clock() - t0 < 25 do task.wait(0.2) end
end)

print("🤖 Robo Dig World is ready!")
