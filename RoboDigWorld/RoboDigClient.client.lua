--[[
	🤖⛏️ ROBO DIG WORLD — SCREEN BUTTONS (LocalScript) 🐾

	WHERE THIS GOES:
	  Roblox Studio > Explorer > StarterPlayer > StarterPlayerScripts
	  Click the + next to StarterPlayerScripts, add a "LocalScript",
	  delete what's inside it, and paste ALL of this in.

	Everything can be done by tapping/clicking buttons — no keyboard needed.
]]

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local remotes = ReplicatedStorage:WaitForChild("RoboDigRemotes")
local Action = remotes:WaitForChild("Action")
local Update = remotes:WaitForChild("Update")
local GetConfig = remotes:WaitForChild("GetConfig")

local config = GetConfig:InvokeServer()
local state = nil

------------------------------------------------------------------------
-- LOOKS
------------------------------------------------------------------------
local FONT = Enum.Font.FredokaOne
local C = {
	panel = Color3.fromRGB(28, 32, 52),
	panel2 = Color3.fromRGB(42, 48, 76),
	slot = Color3.fromRGB(40, 44, 64),
	white = Color3.fromRGB(255, 255, 255),
	dim = Color3.fromRGB(170, 175, 200),
	green = Color3.fromRGB(70, 200, 90),
	red = Color3.fromRGB(230, 80, 80),
	blue = Color3.fromRGB(70, 140, 255),
	orange = Color3.fromRGB(255, 150, 40),
	yellow = Color3.fromRGB(255, 215, 60),
	purple = Color3.fromRGB(160, 90, 240),
	grey = Color3.fromRGB(90, 95, 115),
}
local RARITY_COLOR, RARITY_RANK = {}, {}
for i, r in ipairs(config.rarities) do
	RARITY_COLOR[r.id] = r.color
	RARITY_RANK[r.id] = i
end

local function new(class, props)
	local o = Instance.new(class)
	for k, v in pairs(props) do
		if k ~= "Parent" then o[k] = v end
	end
	if props.Parent then o.Parent = props.Parent end
	return o
end

local function corner(parent, r)
	return new("UICorner", {CornerRadius = UDim.new(0, r or 12), Parent = parent})
end

local function stroke(parent, color, thick)
	return new("UIStroke", {Color = color, Thickness = thick or 2, ApplyStrokeMode = Enum.ApplyStrokeMode.Border, Parent = parent})
end

local function label(props)
	props.BackgroundTransparency = props.BackgroundTransparency or 1
	props.Font = props.Font or FONT
	props.TextColor3 = props.TextColor3 or C.white
	props.TextSize = props.TextSize or 18
	if props.TextWrapped == nil then props.TextWrapped = true end
	return new("TextLabel", props)
end

local function button(props, onClick)
	props.Font = props.Font or FONT
	props.TextColor3 = props.TextColor3 or C.white
	props.TextSize = props.TextSize or 18
	props.AutoButtonColor = true
	if props.TextWrapped == nil then props.TextWrapped = true end
	local b = new("TextButton", props)
	corner(b, 10)
	if onClick then b.Activated:Connect(onClick) end
	return b
end

------------------------------------------------------------------------
-- SCREEN
------------------------------------------------------------------------
local gui = new("ScreenGui", {
	Name = "RoboDigUI", ResetOnSpawn = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling,
	Parent = player:WaitForChild("PlayerGui"),
})

-- Top: stats
local stats = label({
	Name = "Stats", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 4),
	Size = UDim2.new(0, 520, 0, 34), BackgroundTransparency = 0.25, BackgroundColor3 = C.panel,
	TextSize = 18, Text = "🤖 Loading...", Parent = gui,
})
corner(stats, 12)

-- Toast message
local toastLabel = label({
	Name = "Toast", AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 44),
	Size = UDim2.new(0, 560, 0, 44), BackgroundTransparency = 0.15, BackgroundColor3 = Color3.fromRGB(20, 22, 36),
	TextSize = 20, Text = "", Visible = false, Parent = gui,
})
corner(toastLabel, 12)
stroke(toastLabel, C.yellow, 2)
local toastToken = 0
local function toast(text)
	toastToken += 1
	local my = toastToken
	toastLabel.Text = text
	toastLabel.Visible = true
	toastLabel.TextTransparency = 0
	toastLabel.BackgroundTransparency = 0.15
	task.delay(3.5, function()
		if my ~= toastToken then return end
		local info = TweenInfo.new(0.5)
		TweenService:Create(toastLabel, info, {TextTransparency = 1, BackgroundTransparency = 1}):Play()
		task.wait(0.5)
		if my == toastToken then toastLabel.Visible = false end
	end)
end

-- Left: menu buttons
local menu = new("Frame", {
	Name = "Menu", AnchorPoint = Vector2.new(0, 0.5), Position = UDim2.new(0, 8, 0.5, 0),
	Size = UDim2.new(0, 110, 0, 6 * 62), BackgroundTransparency = 1, Parent = gui,
})
new("UIListLayout", {Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder, Parent = menu})
local menuScale = new("UIScale", {Parent = menu})

-- Right: big DIG button
local digBtn = button({
	Name = "Dig", AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -24, 1, -170),
	Size = UDim2.new(0, 124, 0, 124), BackgroundColor3 = C.orange, Text = "⛏️\nDIG!", TextSize = 32, Parent = gui,
})
digBtn:FindFirstChildOfClass("UICorner").CornerRadius = UDim.new(0.5, 0)
stroke(digBtn, Color3.fromRGB(255, 230, 150), 4)
local digScale = new("UIScale", {Parent = digBtn})

-- Make everything fit on small screens
local function fitScreen()
	local cam = workspace.CurrentCamera
	if not cam then return end
	local h = cam.ViewportSize.Y
	local w = cam.ViewportSize.X
	local s = math.clamp(h / 640, 0.55, 1.1)
	menuScale.Scale = s
	digScale.Scale = s
	stats.Size = UDim2.new(0, math.min(520, w - 40), 0, 34)
	toastLabel.Size = UDim2.new(0, math.min(560, w - 40), 0, 44)
end
fitScreen()
if workspace.CurrentCamera then
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(fitScreen)
end

-- Hold DIG to keep digging
local digHeld = false
local digToken = 0
local function startDig()
	digHeld = true
	digToken += 1
	local my = digToken
	task.spawn(function()
		while digHeld and my == digToken do
			Action:FireServer("Dig")
			TweenService:Create(digScale, TweenInfo.new(0.08), {Scale = digScale.Scale}):Play()
			task.wait(0.25)
		end
	end)
end
local function isPress(input)
	return input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch
end
digBtn.InputBegan:Connect(function(input)
	if isPress(input) then startDig() end
end)
digBtn.InputEnded:Connect(function(input)
	if isPress(input) then digHeld = false end
end)
UserInputService.InputEnded:Connect(function(input)
	if isPress(input) then digHeld = false end
end)

------------------------------------------------------------------------
-- ✈️ FLYING (like creative mode!)
------------------------------------------------------------------------
local RunService = game:GetService("RunService")
local FLY_SPEED = 40
local flying = false
local flyUp, flyDown = false, false
local flyParts = {}

local flyPad = new("Frame", {
	Name = "FlyPad", AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -160, 1, -170),
	Size = UDim2.new(0, 84, 0, 176), BackgroundTransparency = 1, Visible = false, Parent = gui,
})
local flyPadScale = new("UIScale", {Parent = flyPad})
local upBtn = button({Position = UDim2.new(0, 0, 0, 0), Size = UDim2.new(1, 0, 0, 84), BackgroundColor3 = C.blue,
	Text = "⬆️\nUp", TextSize = 22, Parent = flyPad})
local downBtn = button({Position = UDim2.new(0, 0, 1, -84), Size = UDim2.new(1, 0, 0, 84), BackgroundColor3 = C.blue,
	Text = "⬇️\nDown", TextSize = 22, Parent = flyPad})
stroke(upBtn, C.white, 2)
stroke(downBtn, C.white, 2)
upBtn.InputBegan:Connect(function(i) if isPress(i) then flyUp = true end end)
upBtn.InputEnded:Connect(function(i) if isPress(i) then flyUp = false end end)
downBtn.InputBegan:Connect(function(i) if isPress(i) then flyDown = true end end)
downBtn.InputEnded:Connect(function(i) if isPress(i) then flyDown = false end end)
UserInputService.InputEnded:Connect(function(i)
	if isPress(i) then flyUp = false; flyDown = false end
end)

local flyBtn = button({
	Name = "Fly", AnchorPoint = Vector2.new(1, 1), Position = UDim2.new(1, -24, 1, -310),
	Size = UDim2.new(0, 124, 0, 60), BackgroundColor3 = Color3.fromRGB(60, 190, 230), Text = "✈️ Fly", TextSize = 24, Parent = gui,
})
stroke(flyBtn, C.white, 3)
local flyBtnScale = new("UIScale", {Parent = flyBtn})

local function stopFlying()
	flying = false
	flyUp, flyDown = false, false
	for _, p in ipairs(flyParts) do p:Destroy() end
	flyParts = {}
	flyPad.Visible = false
	flyBtn.Text = "✈️ Fly"
	flyBtn.BackgroundColor3 = Color3.fromRGB(60, 190, 230)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if hum then
		hum.PlatformStand = false
		hum:ChangeState(Enum.HumanoidStateType.Freefall)
	end
end

local function startFlying()
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not hum or not root or hum.Health <= 0 then return end
	flying = true
	local att = new("Attachment", {Name = "FlyAttachment", Parent = root})
	local lv = new("LinearVelocity", {
		Attachment0 = att, MaxForce = math.huge, RelativeTo = Enum.ActuatorRelativeTo.World,
		VelocityConstraintMode = Enum.VelocityConstraintMode.Vector, VectorVelocity = Vector3.zero, Parent = root,
	})
	local ao = new("AlignOrientation", {
		Attachment0 = att, Mode = Enum.OrientationAlignmentMode.OneAttachment, RigidityEnabled = true,
		CFrame = CFrame.lookAt(Vector3.zero, Vector3.new(root.CFrame.LookVector.X, 0, root.CFrame.LookVector.Z)), Parent = root,
	})
	flyParts = {att, lv, ao}
	hum.PlatformStand = true
	flyPad.Visible = true
	flyBtn.Text = "🛬 Land"
	flyBtn.BackgroundColor3 = C.orange
	toast("✈️ You're flying! Use ⬆️ Up and ⬇️ Down. Tap 🛬 Land to stop.")
end

flyBtn.Activated:Connect(function()
	if flying then stopFlying() else startFlying() end
end)

-- keyboard too, for anyone who has one: E = up, Q = down
UserInputService.InputBegan:Connect(function(input, processed)
	if processed or not flying then return end
	if input.KeyCode == Enum.KeyCode.E or input.KeyCode == Enum.KeyCode.Space then flyUp = true end
	if input.KeyCode == Enum.KeyCode.Q or input.KeyCode == Enum.KeyCode.LeftShift then flyDown = true end
end)
UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.E or input.KeyCode == Enum.KeyCode.Space then flyUp = false end
	if input.KeyCode == Enum.KeyCode.Q or input.KeyCode == Enum.KeyCode.LeftShift then flyDown = false end
end)

RunService.RenderStepped:Connect(function()
	if not flying then return end
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not hum or not root or hum.Health <= 0 or not flyParts[2] or not flyParts[2].Parent then
		stopFlying()
		return
	end
	local move = hum.MoveDirection
	local vertical = (flyUp and 1 or 0) - (flyDown and 1 or 0)
	flyParts[2].VectorVelocity = move * FLY_SPEED + Vector3.new(0, vertical * FLY_SPEED * 0.75, 0)
	if move.Magnitude > 0.1 then
		flyParts[3].CFrame = CFrame.lookAt(Vector3.zero, Vector3.new(move.X, 0, move.Z))
	end
end)

player.CharacterAdded:Connect(function()
	if flying then stopFlying() end
end)

local function fitFly()
	local cam = workspace.CurrentCamera
	if not cam then return end
	local s = math.clamp(cam.ViewportSize.Y / 640, 0.55, 1.1)
	flyPadScale.Scale = s
	flyBtnScale.Scale = s
	-- keep the buttons stacked nicely when they shrink
	flyBtn.Position = UDim2.new(1, -24, 1, -170 - math.floor(140 * s))
	flyPad.Position = UDim2.new(1, -24 - math.floor(136 * s), 1, -170)
end
fitFly()
if workspace.CurrentCamera then
	workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(fitFly)
end

------------------------------------------------------------------------
-- THE BIG PANEL (Bag / Make / Animals)
------------------------------------------------------------------------
local panel = new("Frame", {
	Name = "Panel", AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, 0, 0.53, 0),
	Size = UDim2.new(0.72, 0, 0.78, 0), BackgroundColor3 = C.panel, Visible = false, Parent = gui,
})
corner(panel, 16)
stroke(panel, C.blue, 3)
new("UISizeConstraint", {MaxSize = Vector2.new(780, 600), Parent = panel})

local title = label({Position = UDim2.new(0, 14, 0, 6), Size = UDim2.new(1, -80, 0, 40), TextSize = 26,
	TextXAlignment = Enum.TextXAlignment.Left, Text = "", Parent = panel})
local closeBtn = button({AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -8, 0, 8), Size = UDim2.new(0, 48, 0, 40),
	BackgroundColor3 = C.red, Text = "✖", TextSize = 24, Parent = panel})

local scroll = new("ScrollingFrame", {
	Position = UDim2.new(0, 10, 0, 54), Size = UDim2.new(1, -20, 1, -64), BackgroundTransparency = 1,
	BorderSizePixel = 0, ScrollBarThickness = 10, CanvasSize = UDim2.new(0, 0, 0, 0),
	AutomaticCanvasSize = Enum.AutomaticSize.Y, ScrollingDirection = Enum.ScrollingDirection.Y, Parent = panel,
})

local actionBar = new("Frame", {
	AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 10, 1, -8), Size = UDim2.new(1, -20, 0, 64),
	BackgroundColor3 = C.panel2, Visible = false, Parent = panel,
})
corner(actionBar, 12)

local currentTab = nil
local selectedSlot = nil
local trashArmed = false
local moveFrom = nil

local function bagCount(id)
	if not state then return 0 end
	local n = 0
	for _, s in ipairs(state.bag) do
		if s.id == id then n += s.n end
	end
	return n
end

local function firstSlotWith(test)
	if not state then return nil end
	for i, s in ipairs(state.bag) do
		local info = s.n > 0 and config.items[s.id]
		if info and test(info) then return i end
	end
	return nil
end

local function clear(frame)
	for _, c in ipairs(frame:GetChildren()) do
		if not c:IsA("UICorner") and not c:IsA("UIStroke") then c:Destroy() end
	end
end

local render -- defined below

local function smallButton(parent, text, color, width, onClick)
	return button({Size = UDim2.new(0, width or 130, 0, 46), BackgroundColor3 = color, Text = text, TextSize = 18, Parent = parent}, onClick)
end

------------------------------------------------------------------------
-- 🎒 BAG
------------------------------------------------------------------------
local function renderBag()
	scroll.Size = UDim2.new(1, -20, 1, -136)
	actionBar.Visible = true
	new("UIGridLayout", {
		CellSize = UDim2.new(0.19, 0, 0, 86), CellPadding = UDim2.new(0.0125, 0, 0, 8),
		SortOrder = Enum.SortOrder.LayoutOrder, Parent = scroll,
	})
	new("UIPadding", {PaddingTop = UDim.new(0, 4), PaddingLeft = UDim.new(0, 4), PaddingRight = UDim.new(0, 4), Parent = scroll})

	for i = 1, config.bagSize do
		local s = state.bag[i]
		local info = s and s.n > 0 and config.items[s.id]
		local btn = button({
			LayoutOrder = i, Text = "",
			BackgroundColor3 = info and info.color:Lerp(Color3.new(0, 0, 0), 0.4) or C.slot,
			Parent = scroll,
		}, function()
			if moveFrom and moveFrom ~= i then
				Action:FireServer("Swap", moveFrom, i)
				moveFrom = nil
				selectedSlot = i
			else
				moveFrom = nil
				selectedSlot = (selectedSlot == i) and nil or i
			end
			trashArmed = false
			render()
		end)
		if selectedSlot == i then
			stroke(btn, C.yellow, 4)
		elseif moveFrom then
			stroke(btn, C.blue, 2)
		else
			stroke(btn, Color3.fromRGB(80, 90, 125), 2)
		end
		label({Position = UDim2.new(0, 6, 0, 2), Size = UDim2.new(0, 26, 0, 18), TextSize = 13, TextColor3 = C.dim,
			TextXAlignment = Enum.TextXAlignment.Left, Text = tostring(i), Parent = btn})
		if info then
			label({Position = UDim2.new(0, 0, 0, 8), Size = UDim2.new(1, 0, 0, 44), TextSize = 34, Text = info.icon, Parent = btn})
			label({Position = UDim2.new(0, 2, 1, -28), Size = UDim2.new(1, -4, 0, 26), TextSize = 14, Text = info.name, Parent = btn})
			label({AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -6, 0, 2), Size = UDim2.new(0, 50, 0, 20),
				TextSize = 16, TextColor3 = C.yellow, TextXAlignment = Enum.TextXAlignment.Right, Text = "x" .. s.n, Parent = btn})
		end
	end

	-- the bar at the bottom
	new("UIListLayout", {FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 8),
		VerticalAlignment = Enum.VerticalAlignment.Center, SortOrder = Enum.SortOrder.LayoutOrder, Parent = actionBar})
	new("UIPadding", {PaddingLeft = UDim.new(0, 10), PaddingRight = UDim.new(0, 10), Parent = actionBar})

	local s = selectedSlot and state.bag[selectedSlot]
	local info = s and s.n > 0 and config.items[s.id]
	if moveFrom then
		label({LayoutOrder = 1, Size = UDim2.new(0, 330, 1, 0), TextSize = 18, TextXAlignment = Enum.TextXAlignment.Left,
			Text = "↔️ Now tap the space to move it to!", Parent = actionBar})
		smallButton(actionBar, "Cancel", C.grey, 110, function() moveFrom = nil; render() end).LayoutOrder = 2
	elseif info then
		label({LayoutOrder = 1, Size = UDim2.new(0, 190, 1, 0), TextSize = 18, TextXAlignment = Enum.TextXAlignment.Left,
			Text = info.icon .. " " .. info.name .. " x" .. s.n, Parent = actionBar})
		if info.hatch then
			smallButton(actionBar, "🐣 Hatch!", C.green, 120, function()
				Action:FireServer("Hatch", selectedSlot)
			end).LayoutOrder = 2
		end
		if info.place then
			smallButton(actionBar, "🏠 Put at base", C.green, 150, function()
				Action:FireServer("Place", selectedSlot)
			end).LayoutOrder = 3
		end
		smallButton(actionBar, "↔️ Move", C.blue, 100, function()
			moveFrom = selectedSlot
			render()
		end).LayoutOrder = 4
		smallButton(actionBar, trashArmed and "❗ Sure? Tap again" or "🗑️ Throw away", trashArmed and C.red or C.grey, 160, function()
			if trashArmed then
				Action:FireServer("Trash", selectedSlot)
				trashArmed = false
				selectedSlot = nil
			else
				trashArmed = true
			end
			render()
		end).LayoutOrder = 5
	else
		label({LayoutOrder = 1, Size = UDim2.new(0, 300, 1, 0), TextSize = 18, TextXAlignment = Enum.TextXAlignment.Left,
			Text = "👆 Tap a space to use what's in it.", Parent = actionBar})
		if state.placed > 0 then
			smallButton(actionBar, "📦 Pick up decoration", C.purple, 220, function()
				Action:FireServer("PickUp")
			end).LayoutOrder = 2
		end
	end
end

------------------------------------------------------------------------
-- 🔨 MAKE STUFF
------------------------------------------------------------------------
local function hex(c)
	return string.format("#%02X%02X%02X", math.floor(c.R * 255), math.floor(c.G * 255), math.floor(c.B * 255))
end

local function renderMake()
	scroll.Size = UDim2.new(1, -20, 1, -64)
	actionBar.Visible = false
	new("UIListLayout", {Padding = UDim.new(0, 8), SortOrder = Enum.SortOrder.LayoutOrder, Parent = scroll})
	new("UIPadding", {PaddingRight = UDim.new(0, 12), Parent = scroll})

	for i, r in ipairs(config.recipes) do
		local row = new("Frame", {LayoutOrder = i, Size = UDim2.new(1, 0, 0, 88), BackgroundColor3 = C.panel2, Parent = scroll})
		corner(row, 12)
		label({Position = UDim2.new(0, 6, 0, 0), Size = UDim2.new(0, 60, 1, 0), TextSize = 38, Text = r.icon, Parent = row})
		label({Position = UDim2.new(0, 70, 0, 6), Size = UDim2.new(1, -220, 0, 26), TextSize = 22,
			TextXAlignment = Enum.TextXAlignment.Left, Text = r.name, Parent = row})
		label({Position = UDim2.new(0, 70, 0, 30), Size = UDim2.new(1, -220, 0, 22), TextSize = 15, TextColor3 = C.dim,
			TextXAlignment = Enum.TextXAlignment.Left, Text = r.desc, Parent = row})

		local canMake = true
		local parts = {}
		for _, need in ipairs(r.needs) do
			local id, n = need[1], need[2]
			local have = bagCount(id)
			local ok = have >= n
			if not ok then canMake = false end
			local item = config.items[id]
			table.insert(parts, string.format('<font color="%s">%s %s %d/%d</font>',
				hex(ok and C.green or Color3.fromRGB(255, 120, 120)), item.icon, item.name, math.min(have, n), n))
		end
		label({Position = UDim2.new(0, 70, 0, 54), Size = UDim2.new(1, -220, 0, 28), TextSize = 16, RichText = true,
			TextXAlignment = Enum.TextXAlignment.Left, Text = "Needs: " .. table.concat(parts, "   "), Parent = row})

		local done = false
		local doneText = "✅ Got it!"
		if r.kind == "drill" and state.drill >= r.level then done = true
		elseif r.kind == "speed" and state.speed then done = true
		elseif r.kind == "jump" and state.jump then done = true
		elseif r.kind == "pen" and state.pens >= config.maxPens then done = true; doneText = "✅ All built!"
		end
		local btnText = done and doneText or (canMake and "🔨 Make!" or "🔒 Need more")
		local color = done and C.grey or (canMake and C.green or Color3.fromRGB(110, 90, 60))
		local b = button({AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -10, 0.5, 0), Size = UDim2.new(0, 130, 0, 54),
			BackgroundColor3 = color, Text = btnText, TextSize = 18, Parent = row}, function()
			Action:FireServer("Craft", r.id)
		end)
		if r.kind == "pen" then
			label({AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -10, 0, 2), Size = UDim2.new(0, 130, 0, 16),
				TextSize = 13, TextColor3 = C.dim, Text = "You have " .. state.pens .. "/" .. config.maxPens, Parent = row})
		end
		if canMake and not done then stroke(b, C.yellow, 2) end
	end
end

------------------------------------------------------------------------
-- 🐾 ANIMALS
------------------------------------------------------------------------
local function renderAnimals()
	scroll.Size = UDim2.new(1, -20, 1, -64)
	actionBar.Visible = false
	new("UIListLayout", {Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder, Parent = scroll})
	new("UIPadding", {PaddingRight = UDim.new(0, 12), Parent = scroll})

	local following, kinds = 0, {}
	local kindCount = 0
	for _, a in ipairs(state.animals) do
		if a.s == "follow" then following += 1 end
		if not kinds[a.t] then kinds[a.t] = true; kindCount += 1 end
	end
	local penSpace = 0
	for _, n in pairs(state.penCounts) do penSpace += config.penCapacity - n end

	local top = new("Frame", {LayoutOrder = 0, Size = UDim2.new(1, 0, 0, 84), BackgroundColor3 = C.panel2, Parent = scroll})
	corner(top, 12)
	label({Position = UDim2.new(0, 12, 0, 4), Size = UDim2.new(1, -200, 0, 26), TextSize = 19, TextXAlignment = Enum.TextXAlignment.Left,
		Text = "🐾 " .. #state.animals .. " animals   🚶 Following " .. following .. "/" .. config.maxFollowers, Parent = top})
	label({Position = UDim2.new(0, 12, 0, 30), Size = UDim2.new(1, -200, 0, 24), TextSize = 16, TextColor3 = C.dim, TextXAlignment = Enum.TextXAlignment.Left,
		Text = "🏡 " .. state.pens .. " enclosures (" .. penSpace .. " spaces free)", Parent = top})
	label({Position = UDim2.new(0, 12, 0, 54), Size = UDim2.new(1, -200, 0, 24), TextSize = 16, TextColor3 = C.yellow, TextXAlignment = Enum.TextXAlignment.Left,
		Text = "📖 Kinds found: " .. kindCount .. " / " .. config.animalCount, Parent = top})

	local eggSlot = firstSlotWith(function(info) return info.hatch ~= nil end)
	local hatchBtn = button({AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -10, 0.5, 0), Size = UDim2.new(0, 170, 0, 60),
		BackgroundColor3 = eggSlot and C.green or C.grey, Text = eggSlot and "🐣 Hatch an egg!" or "🥚 No eggs\n(dig for them!)",
		TextSize = 18, Parent = top}, function()
		local slot = firstSlotWith(function(info) return info.hatch ~= nil end)
		if slot then
			Action:FireServer("Hatch", slot)
		else
			toast("🥚 You have no eggs. Dig in the pit to find some, or make one in 🔨 Make!")
		end
	end)
	if eggSlot then stroke(hatchBtn, C.yellow, 2) end

	if #state.animals == 0 then
		label({LayoutOrder = 1, Size = UDim2.new(1, 0, 0, 80), TextSize = 20, TextColor3 = C.dim,
			Text = "No animals yet! Dig to find 🥚 eggs, then hatch them.", Parent = scroll})
		return
	end

	local list = table.clone(state.animals)
	local modeRank = {follow = 1, pen = 2, rest = 3}
	table.sort(list, function(a, b)
		if modeRank[a.s] ~= modeRank[b.s] then return modeRank[a.s] < modeRank[b.s] end
		local ia, ib = config.animals[a.t], config.animals[b.t]
		local ra, rb = ia and RARITY_RANK[ia.rarity] or 0, ib and RARITY_RANK[ib.rarity] or 0
		if ra ~= rb then return ra > rb end
		return a.id < b.id
	end)

	for i, a in ipairs(list) do
		local info = config.animals[a.t] or {name = a.t, icon = "❓", rarity = "Common"}
		local row = new("Frame", {LayoutOrder = i, Size = UDim2.new(1, 0, 0, 64), BackgroundColor3 = C.panel2, Parent = scroll})
		corner(row, 12)
		stroke(row, RARITY_COLOR[info.rarity] or C.grey, 2)
		label({Position = UDim2.new(0, 4, 0, 0), Size = UDim2.new(0, 56, 1, 0), TextSize = 34, Text = info.icon, Parent = row})
		label({Position = UDim2.new(0, 62, 0, 6), Size = UDim2.new(1, -420, 0, 26), TextSize = 20, TextXAlignment = Enum.TextXAlignment.Left,
			TextColor3 = RARITY_COLOR[info.rarity] or C.white, Text = info.name, Parent = row})
		local where = a.s == "follow" and "🚶 Following you" or (a.s == "pen" and ("🏡 In Pen " .. tostring(a.p)) or "😴 Resting")
		label({Position = UDim2.new(0, 62, 0, 32), Size = UDim2.new(1, -420, 0, 24), TextSize = 15, TextColor3 = C.dim,
			TextXAlignment = Enum.TextXAlignment.Left, Text = info.rarity .. " · " .. where, Parent = row})

		local btns = new("Frame", {AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -8, 0.5, 0), Size = UDim2.new(0, 348, 0, 48),
			BackgroundTransparency = 1, Parent = row})
		new("UIListLayout", {FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 6),
			HorizontalAlignment = Enum.HorizontalAlignment.Right, SortOrder = Enum.SortOrder.LayoutOrder, Parent = btns})
		for k, opt in ipairs({{"follow", "🚶 Follow", C.blue}, {"pen", "🏡 Pen", C.green}, {"rest", "😴 Rest", C.purple}}) do
			local isNow = a.s == opt[1]
			local b = smallButton(btns, opt[2], isNow and opt[3] or C.grey, 110, function()
				if not isNow then Action:FireServer("Animal", a.id, opt[1]) end
			end)
			b.LayoutOrder = k
			if isNow then stroke(b, C.white, 2) end
		end
	end
end

------------------------------------------------------------------------
-- OPEN / CLOSE PANELS
------------------------------------------------------------------------
local TABS = {
	bag = {title = "🎒 Your Bag (20 spaces)", fn = renderBag},
	make = {title = "🔨 Make Stuff", fn = renderMake},
	animals = {title = "🐾 Your Animals", fn = renderAnimals},
}

render = function()
	if not currentTab or not state then return end
	local keep = scroll.CanvasPosition
	clear(scroll)
	clear(actionBar)
	title.Text = TABS[currentTab].title
	TABS[currentTab].fn()
	task.defer(function() scroll.CanvasPosition = keep end)
end

local function openTab(tab)
	if currentTab == tab then
		currentTab = nil
		panel.Visible = false
		return
	end
	currentTab = tab
	selectedSlot, trashArmed, moveFrom = nil, false, nil
	scroll.CanvasPosition = Vector2.new(0, 0)
	panel.Visible = true
	render()
end
closeBtn.Activated:Connect(function()
	currentTab = nil
	panel.Visible = false
end)

local menuItems = {
	{"🎒 Bag", C.blue, function() openTab("bag") end},
	{"🔨 Make", C.orange, function() openTab("make") end},
	{"🐾 Animals", C.green, function() openTab("animals") end},
	{"🏠 My Base", C.purple, function() Action:FireServer("Teleport", "base") end},
	{"⛏️ Dig Pit", Color3.fromRGB(150, 100, 60), function() Action:FireServer("Teleport", "pit") end},
	{"🎨 Colour", Color3.fromRGB(230, 90, 160), function() Action:FireServer("Color") end},
}
for i, m in ipairs(menuItems) do
	local b = button({LayoutOrder = i, Size = UDim2.new(1, 0, 0, 56), BackgroundColor3 = m[2], Text = m[1], TextSize = 19, Parent = menu}, m[3])
	stroke(b, Color3.fromRGB(255, 255, 255), 2)
end

------------------------------------------------------------------------
-- HATCH CELEBRATION
------------------------------------------------------------------------
local hatchFrame = new("Frame", {
	AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.new(0.5, 0, 0.45, 0), Size = UDim2.new(0, 340, 0, 270),
	BackgroundColor3 = C.panel, Visible = false, ZIndex = 10, Parent = gui,
})
corner(hatchFrame, 20)
local hatchStroke = stroke(hatchFrame, C.yellow, 5)
local hatchScale = new("UIScale", {Parent = hatchFrame})
local hatchTop = label({Position = UDim2.new(0, 0, 0, 8), Size = UDim2.new(1, 0, 0, 30), TextSize = 24, Text = "🎉 You hatched... 🎉", ZIndex = 11, Parent = hatchFrame})
local hatchIcon = label({Position = UDim2.new(0, 0, 0, 40), Size = UDim2.new(1, 0, 0, 120), TextSize = 100, Text = "", ZIndex = 11, Parent = hatchFrame})
local hatchName = label({Position = UDim2.new(0, 10, 0, 160), Size = UDim2.new(1, -20, 0, 40), TextSize = 32, Text = "", ZIndex = 11, Parent = hatchFrame})
local hatchWhere = label({Position = UDim2.new(0, 10, 0, 205), Size = UDim2.new(1, -20, 0, 50), TextSize = 17, TextColor3 = C.dim, Text = "", ZIndex = 11, Parent = hatchFrame})
local hatchToken = 0

local function showHatch(info)
	local a = config.animals[info.t]
	if not a then return end
	hatchToken += 1
	local my = hatchToken
	local col = RARITY_COLOR[a.rarity] or C.white
	hatchTop.Text = "🎉 You hatched... 🎉"
	hatchIcon.Text = a.icon
	hatchName.Text = a.name
	hatchName.TextColor3 = col
	hatchStroke.Color = col
	hatchWhere.Text = string.upper(a.rarity) .. "!  It " .. tostring(info.where)
	hatchFrame.Visible = true
	hatchScale.Scale = 0.2
	TweenService:Create(hatchScale, TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out), {Scale = 1}):Play()
	task.delay(3.5, function()
		if my == hatchToken then hatchFrame.Visible = false end
	end)
end
hatchFrame.InputBegan:Connect(function(input)
	if isPress(input) then hatchFrame.Visible = false end
end)

------------------------------------------------------------------------
-- MESSAGES FROM THE SERVER
------------------------------------------------------------------------
local function refreshStats()
	if not state then return end
	local used = 0
	for _, s in ipairs(state.bag) do
		if s.n > 0 then used += 1 end
	end
	local drillNames = {[1] = "Basic", [2] = "Iron", [3] = "Gold", [5] = "Crystal"}
	local text = "⛏️ " .. (drillNames[state.drill] or ("Lv" .. state.drill)) .. " Drill   🎒 " .. used .. "/" .. config.bagSize
		.. "   🐾 " .. #state.animals .. " animals"
	if not state.canSave then text = text .. "   ⚠️ not saving" end
	stats.Text = text
end

Update.OnClientEvent:Connect(function(kind, payload)
	if kind == "state" then
		state = payload
		refreshStats()
		if currentTab then render() end
	elseif kind == "toast" then
		toast(payload)
	elseif kind == "hatch" then
		showHatch(payload)
	end
end)

Action:FireServer("Hello")
