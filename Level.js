
const c1 = "rgb(175, 175, 175)" 
const c2 = "rgb(200, 200, 200)" 

const NameMap = [
    null, //0
    "is", //1
    "push", //2
    "and", //!3
    "defeat", //4
    "win", //5
    "all", //6
    "you", //7
    "not", //!8
    "pull", //9

    "weak", //!10
    "strong", //!11
    "float", //!12
    "melt", //!13
    "hot", //!14
    "open", //!15
    "shut", //!16

    "poo", //17
    "star", //18
    "rock", //19
    "flag", //20
    "ghost", //21
    "fire", //22
    "fruit", //23
    "water", //24
    "box", //25
    "brick", //26
    "skull", //27
    "flower", //28
    "key", //29

    "text", //30

    "💩", //31
    "⭐", //32
    "🪨", //33
    "🚩", //34
    "👻", //35
    "🔥", //36
    "🍇", //37
    "💧", //38
    "📦", //39
    "🧱", //40
    "💀", //41
    "🌺", //42
    "🔑", //43

]
const WordToSubject = {
    "poo": "💩",
    "star": "⭐",
    "rock": "🪨",
    "flag": "🚩",
    "ghost": "👻",
    "fire": "🔥",
    "fruit": "🍇",
    "water": "💧",
    "box": "📦",
    "brick": "🧱",
    "skull": "💀",
    "flower": "🌺",
    "key:": "🔑",

}
const Objects = []
Object.keys(WordToSubject).forEach(key => {
    const value = WordToSubject[key];
    Objects.push(value)
});
const SubjectToWord = {};
for (const word in WordToSubject) {
    const subject = WordToSubject[word];
    SubjectToWord[subject] = word;
}




/*
let World = [
    [0, 0, 0, 0, 0, 0, 32, 31],
    [0, 0, 0, 0, 0, 18, 0, 0],
    [0, 0, 0, 0, 17, 1, 7, 0],
    [0, 0, 0, 0, 0, 7, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [33, 33, 0, 33, 33, 33, 33, 33],
    [0, 20, 0, 5, 33, 0, 33, 34],
    [28, 1, 0, 0, 0, 0, 33, 42],
]
*/
let World = [
    [32, 0, 7, 1, 18],
    [0, 0, 0, 0, 0],
    [0, 0, 1, 1, 0],
    [0, 0, 0, 0, 0],
    [0, 30, 0, 1, 9],
]
/*
let World = [
    [32, 0, 33, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 19, 1, 0, 0],
    [0, 0, 0, 20, 0],
    [7, 1, 18, 0, 0],
]
*/
const Width = World.length
const Height = World[0].length
let IdGrid = Array.from({ length: Width }, () => Array(Height).fill(0));
let NextId = 1;

for (let r = 0; r < Width; r++) {
    for (let c = 0; c < Height; c++) {
        if (World[r][c] !== 0) {
            IdGrid[r][c] = NextId++;
        }
    }
}

const Board = document.getElementById("Board");
const EntityEls = {};

function SetBoardSize(rows, cols, cellPx = 70) {
    Board.style.setProperty("--rows", rows);
    Board.style.setProperty("--cols", cols);
    Board.style.setProperty("--cell", cellPx + "px");
}
let BoldIds = {};
let RuleState = {
    subjectsByProperty: {},   
    positionsByProperty: {},
    pushableSubjects: [],
    pullSubjects: [],

    IsText: null,
    IsTextWin: null,
    IsTextDefeat: null,
    IsTextPull: null,
};
const ValidProps = { you: true, win: true, defeat: true, push: true, pull: true, text: true };

SetBoardSize(Width, Height, 70);
BuildCells(Width, Height)

RebuildRuleState();
RebuildStatementBold();

RenderEntities(WorldToEntities())
CheckWinNow();


function GenRandomWorld() {
    for (let row = 0; row < Width; row++) {
        for (let col = 0; col < Height; col++) {
            if (Math.random() < 0.5) {

                World[row][col] = Math.floor(Math.random() * 14)
            } else {
                World[row][col] = 0
            }
        }
    }
}

let i = 0
function GetNeighbors(Position, Diagonal) {
    return Diagonal ?
        [
            [Position[0], Position[1]],
            [Position[0], Position[1]],
            [Position[0], Position[1]],
            [Position[0], Position[1]],

            [Position[0], Position[1]],
            [Position[0], Position[1]],
            [Position[0], Position[1]],
            [Position[0], Position[1]],

        ]
        :
        [
            [Position[0] + 1, Position[1]],
            [Position[0] - 1, Position[1]],
            [Position[0], Position[1] + 1],
            [Position[0], Position[1] - 1],
        ]
}



function GetCellPx() {
    const v = getComputedStyle(Board).getPropertyValue("--cell").trim();
    return Number(v.replace("px", ""));
}

function BuildCells(rows, cols) {
    Board.innerHTML = "";
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.style.backgroundColor = ((r + c) % 2 == 0) ? c1 : c2;
            Board.appendChild(cell);
        }
    }
}

function EnsureEntityEl(id) {
    let el = EntityEls[id];
    if (el) return el;

    el = document.createElement("div");
    el.className = "entity tween";
    el.dataset.id = id;

    Board.appendChild(el);
    EntityEls[id] = el;
    return el;
}

function RebuildStatementBold() {
    const bold = {};

    const dirs = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
    ];

    for (let r = 0; r < Width; r++) {
        for (let c = 0; c < Height; c++) {
            if (GetType([r, c]) !== "is") continue;

            for (const d of dirs) {
                const subjectCell = [r - d[0], c - d[1]];
                const propCell = [r + d[0], c + d[1]];

                if (!IsInBounds(subjectCell) || !IsInBounds(propCell)) continue;

                const subjectWord = GetType(subjectCell);
                const propWord = GetType(propCell);
                if (!ValidProps[propWord]) continue;

                const subjectIsValid =
                    (subjectWord in WordToSubject) ||
                    (subjectWord === "all") ||
                    (subjectWord === "text");

                if (!subjectIsValid) continue;

                const idSubject = IdGrid[subjectCell[0]][subjectCell[1]];
                const idIs = IdGrid[r][c];
                const idProp = IdGrid[propCell[0]][propCell[1]];

                if (idSubject) bold[idSubject] = true;
                if (idIs) bold[idIs] = true;
                if (idProp) bold[idProp] = true;
            }
        }
    }

    BoldIds = bold;
}

function TransformWordSubjectToObject(subjectWord, newWord) {
    if (!(subjectWord in WordToSubject)) return
    if (!(newWord in WordToSubject)) return

    const fromEmoji = WordToSubject[subjectWord]
    const toEmoji   = WordToSubject[newWord]
    const toId = NameMap.indexOf(toEmoji)
    if (toId === -1) {
        console.warn("Transform failed: emoji not in NameMap:", toEmoji)
        return;
    }
    for (let r = 0; r < Width; r++) {
        for (let c = 0; c < Height; c++) {
            if (GetType([r, c]) === fromEmoji) {
                World[r][c] = toId;
            }
        }
    }
}

function SetEntityVisual(el, text) {
    el.textContent = text;
}
function MoveEntityElToCell(el, row, col, tween = true) {
    const cellPx = GetCellPx();
    const x = col * cellPx;
    const y = row * cellPx;

    if (!tween) {
        el.classList.add("no-tween");
        el.getBoundingClientRect();
    } else {
        el.classList.remove("no-tween");
    }

    el.style.transform = `translate(${x}px, ${y}px)`;
}

function WorldToEntities() {
    const entities = [];
    for (let r = 0; r < Width; r++) {
        for (let c = 0; c < Height; c++) {
            if (World[r][c] === 0) continue;

            entities.push({
                id: IdGrid[r][c],
                row: r,
                col: c,
                text: NameMap[World[r][c]]
            });
        }
    }

    return entities;
}


function RenderEntities(entities) {
    const seen = {};

    for (const e of entities) {
        const el = EnsureEntityEl(e.id);
        SetEntityVisual(el, e.text);

        el.style.fontWeight = BoldIds[e.id] ? "bold" : "normal";

        MoveEntityElToCell(el, e.row, e.col, true);
        seen[e.id] = true;
    }

    for (const id in EntityEls) {
        if (!seen[id]) {
            EntityEls[id].remove();
            delete EntityEls[id];
        }
    }
}





function MoveDirection(Position, Direction) {
    const r0 = Position[0], c0 = Position[1];
    const r1 = r0 + Direction[0], c1 = c0 + Direction[1];

    World[r1][c1] = World[r0][c0];
    World[r0][c0] = 0;

    IdGrid[r1][c1] = IdGrid[r0][c0];
    IdGrid[r0][c0] = 0;
}

ControllingSpots = {}

function IsInBounds(Position) {
    return Position[0] >= 0 && Position[0] < Width && Position[1] >= 0 && Position[1] < Height
}
function GetType(Position) {
    if (IsInBounds(Position)) {
        return NameMap[World[Position[0]][Position[1]]]
    }
    return null
}

function IsEmpty(Position) {
    return GetType(Position) == null
}
function Minus(P0, P1) {
    return [P0[0] - P1[0], P0[1] - P1[1]]
}
function Add(P0, P1) {
    return [P0[0] + P1[0], P0[1] + P1[1]]
}
function Invert(Position) {
    return [-Position[0], -Position[1]]
}
function Equals(P0, P1) {
    return P0[0] == P1[0] && P0[1] == P1[1]
}
function IsObjectType(t) {
    return t && Objects.includes(t);
}

function IsTextType(t) {
    return t && !Objects.includes(t);
}

function FinishedLevel() {
    console.log("you wonn")
}
function LostLevel() {
    console.log("you lost")
}
function FindType(Type) {
    Found = null
    for (let row = 0; row < Width; row++) {
        for (let col = 0; col < Height; col++) {
            if (GetType([row, col]) == Type) {
                Found = Found != null ? Found : []
                Found.push([row, col])
            }
        }
    }
    return Found
}
function IsPushable(Position) {
    const Name = NameMap[World[Position[0]][Position[1]]]
    if (Objects.includes(Name)) {
        if (!GetPushable().includes(Name)) {
            return false
        }
    }
    return true
}
function IsPullable(pos) {
    const t = GetType(pos);
    if (!t) return false;
    if (!Objects.includes(t)) return RuleState.IsTextPull
    return RuleState.pullSubjects.includes(t)
}


function GetPushable() {
    return RuleState.pushableSubjects;
}

function GetDefeatCons() {
    const base = RuleState.positionsByProperty["defeat"] || [];
    if (!RuleState.IsTextDefeat) return base;

    const merged = [];
    const seen = {};
    for (const p of base) {
        const k = p[0] + "," + p[1];
        if (!seen[k]) { seen[k] = true; merged.push(p); }
    }
    for (const p of GetAllTextPositions()) {
        const k = p[0] + "," + p[1];
        if (!seen[k]) { seen[k] = true; merged.push(p); }
    }
    return merged;
}


function GetAllTextPositions() {
    const out = [];
    for (let r = 0; r < Width; r++) {
        for (let c = 0; c < Height; c++) {
            const t = GetType([r, c]);
            if (IsTextType(t)) out.push([r, c]);
        }
    }
    return out;
}

function GetWinCons() {
    const base = RuleState.positionsByProperty["win"] || [];
    if (!RuleState.IsTextWin) return base;

    const merged = [];
    const seen = {};
    for (const p of base) {
        const k = p[0] + "," + p[1];
        if (!seen[k]) { seen[k] = true; merged.push(p); }
    }
    for (const p of GetAllTextPositions()) {
        const k = p[0] + "," + p[1];
        if (!seen[k]) { seen[k] = true; merged.push(p); }
    }
    return merged;
}


function CheckWinNow() {
    const you = SearchControlling()
    const win = GetWinCons()

    const winL = {};
    for (const p of win) winL[p[0] + "," + p[1]] = true;

    for (const p of you) {
        for (const n of GetNeighbors(p, false)) {
            if (!IsInBounds(n)) continue;
            if (winL[n[0] + "," + n[1]]) {
                FinishedLevel();
                return true;
            }
        }
    }
    return false;
}

function CheckDefeatNow() {
    const you = SearchControlling();
    const defeat = GetDefeatCons();

    const defeatL = {};
    for (const p of defeat) defeatL[p[0] + "," + p[1]] = true;

    for (const p of you) {
        if (defeatL[p[0] + "," + p[1]]) {
            LostLevel();
            return true;
        }
    }
    return false;
}

function SearchControlling() {
    const Controlling = []
    const AllButText = RuleState.positionsByProperty["you"]
    if (AllButText) {
        for (const p of AllButText) {
            Controlling.push(p);
        }
    }
    if (RuleState.IsText) {
        for (let row = 0; row < Width; row++) {
            for (let col = 0; col < Height; col++) {
                const Name = NameMap[World[row][col]]
                if (Name && !Objects.includes(Name)) {
                    Controlling.push([row, col])
                }
            }
        }
    }
    return Controlling || [];
}


function GetPositionsForProperty(property) {
    const positions = [];
    const subjects = GetSubjectsForProperty(property);
    for (const subject of subjects) {
        const found = FindType(subject);
        if (!found) continue;
        for (const pos of found) positions.push(pos);
    }
    return positions;
}

function TransformWordSubjectToText(subjectWord) {
    const emoji = WordToSubject[subjectWord];
    if (!emoji) return;

    const wordId = NameMap.indexOf(subjectWord)
    if (wordId < 0) return;

    for (let r = 0; r < Width; r++) {
        for (let c = 0; c < Height; c++) {
            if (GetType([r, c]) === emoji) {
                World[r][c] = wordId;
                if (IdGrid) IdGrid[r][c] = NextId++;
            }
        }
    }
}


function RebuildRuleState(propertiesToTrack = ["you", "win", "defeat", "push", "pull", "text"]) {
    const positionsByType = {};

    for (let row = 0; row < Width; row++) {
        for (let col = 0; col < Height; col++) {
            const pos = [row, col];
            const type = GetType(pos);

            if (!positionsByType[type]) {
                positionsByType[type] = [];
            }
            positionsByType[type].push(pos);
        }
    }
    const AllObjectsPresent = [];
    for (const t in positionsByType) {
        if (IsObjectType(t)) AllObjectsPresent.push(t);
    }

    const subjectsByProperty = {};
    for (const prop of propertiesToTrack) {
        subjectsByProperty[prop] = {};
    }

    let IsText = false;
    let IsTextWin = false
    let IsTextDefeat = false;
    let IsTextPull = false

    for (let row = 0; row < Width; row++) {
        for (let col = 0; col < Height; col++) {
            const isCell = [row, col];
            if (GetType(isCell) !== "is") continue;

            const dirs = [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
            ];

            for (const d of dirs) {
                const subjectCell = [row - d[0], col - d[1]];
                const propCell = [row + d[0], col + d[1]];
                if (!IsInBounds(subjectCell) || !IsInBounds(propCell)) continue;

                const subjectWord = GetType(subjectCell)
                const propWord = GetType(propCell)

                if (subjectWord === "text" && propWord === "you") {
                    IsText = true;
                }
                if (subjectWord === "text" && propWord === "win") {
                    IsTextWin = true;
                }
                if (subjectWord === "text" && propWord === "defeat") {
                    IsTextDefeat = true;
                }
                if (subjectWord === "text" && propWord === "pull") {
                    IsTextPull = true;
                }


                if (subjectWord === "all") {
                    if (propWord in subjectsByProperty) {
                        // Apply property to ALL OBJECTS (emojis)
                        for (const subjEmoji of AllObjectsPresent) {
                            subjectsByProperty[propWord][subjEmoji] = true;
                        }
                        if (propWord === "you") IsText = true;
                        if (propWord === "win") IsTextWin = true;
                        if (propWord === "defeat") IsTextDefeat = true;
                    }
                }
                if ((subjectWord in WordToSubject) && propWord === "text") {
                    TransformWordSubjectToText(subjectWord);
                    continue;
                }
                if ((subjectWord in WordToSubject) && (propWord in WordToSubject)) {
                    if (typeof TransformWordSubjectToObject === "function") {
                        TransformWordSubjectToObject(subjectWord, propWord);
                    }
                    continue;
                }
                if (propWord in subjectsByProperty) {
                    if (subjectWord in WordToSubject) {
                        subjectsByProperty[propWord][WordToSubject[subjectWord]] = true;
                    }
                    if (subjectWord === "all") {
                        subjectsByProperty[propWord].__all__ = true;
                    }
                    if (subjectWord === "text") {
                        subjectsByProperty[propWord].__text__ = true;
                    }
                }

            }

        }
    }

    const finalSubjectsByProperty = {};
    const positionsByProperty = {};

    for (const prop of propertiesToTrack) {
        const subjectKeys = Object.keys(subjectsByProperty[prop]);
        finalSubjectsByProperty[prop] = subjectKeys;

        const positions = [];
        for (const subject of subjectKeys) {
            const found = positionsByType[subject];
            if (!found) continue;
            for (const p of found) positions.push(p);
        }

        positionsByProperty[prop] = positions;
    }

    RuleState.subjectsByProperty = finalSubjectsByProperty;
    RuleState.positionsByProperty = positionsByProperty;
    RuleState.pushableSubjects = finalSubjectsByProperty["push"] || [];
    RuleState.pullSubjects = finalSubjectsByProperty["pull"] || [];


    RuleState.IsText = IsText;
    RuleState.IsTextWin = IsTextWin
    RuleState.IsTextDefeat = IsTextDefeat
    RuleState.IsTextPull = IsTextPull


}
function Move(Direction) {
    RebuildRuleState();
    const AllControlling = SearchControlling();
    if (Direction[0] === 1) {
        AllControlling.sort((a, b) => b[0] - a[0]); // +row
    } else if (Direction[0] === -1) {
        AllControlling.sort((a, b) => a[0] - b[0]); // -row
    } else if (Direction[1] === 1) {
        AllControlling.sort((a, b) => b[1] - a[1]); // +col
    } else if (Direction[1] === -1) {
        AllControlling.sort((a, b) => a[1] - b[1]); // -col
    }

    const seenCtrl = {};
    const ctrlUnique = [];
    for (const p of AllControlling) {
        const k = p[0] + "," + p[1];
        if (seenCtrl[k]) continue;
        seenCtrl[k] = true;
        ctrlUnique.push(p);
    }

    for (const Controlling of ctrlUnique) {
        const r0 = Controlling[0], c0 = Controlling[1];
        if (World[r0][c0] === 0) continue
        const oldPos = [r0, c0];
        const myId = IdGrid[r0][c0];

        let next = Add(oldPos, Direction)
        if (!IsInBounds(next)) continue

        const pullChain = [];
        const behind0 = Add(oldPos, Invert(Direction));
        if (IsInBounds(behind0) && !IsEmpty(behind0) && IsPullable(behind0)) {
            let p = behind0;
            while (IsInBounds(p) && !IsEmpty(p) && IsPullable(p)) {
                pullChain.push(p);
                p = Add(p, Invert(Direction));
            }
        }
        if (!IsEmpty(next)) {
            let foundLast = false;
            while (!foundLast) {
                const last = next;
                next = Add(next, Direction);
                if (!IsInBounds(next) || !IsPushable(last)) break;
                if (IsEmpty(next)) foundLast = last;
            }
            if (!foundLast) continue;

            const front = Add(oldPos, Direction);
            let cur = foundLast;
            while (true) {
                MoveDirection(cur, Direction);
                if (Equals(cur, front)) break;
                cur = Add(cur, Invert(Direction));
            }
        }

        if (World[oldPos[0]][oldPos[1]] === 0) continue;
        if (IdGrid[oldPos[0]][oldPos[1]] !== myId) continue;

        MoveDirection(oldPos, Direction);

        for (let i = 0; i < pullChain.length; i++) {
            MoveDirection(pullChain[i], Direction);
        }

    }
    RebuildRuleState();
    RebuildStatementBold();
    if (CheckWinNow()) {
        RenderEntities(WorldToEntities());
        return;
    }
    if (CheckDefeatNow()) {
        RenderEntities(WorldToEntities());
        return;
    }

    RenderEntities(WorldToEntities());
}


window.addEventListener("keydown", function (event) {
    if (event.defaultPrevented) {
        return
    }
    switch (event.key) {
        case "ArrowRight":
            Move([0, 1])
            break
        case "ArrowLeft":
            Move([0, -1])
            break
        case "ArrowUp":
            Move([-1, 0])
            break
        case "ArrowDown":
            Move([1, 0])
            break
        default:
            return;
    }
    event.preventDefault();
}, true);