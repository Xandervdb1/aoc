// The inventory algorithm and controls are separate from the p5.js shed scene.
let values = [];
let ids = [];
let counts = new Map();
let heights = [];
let position = 0;
let running = false;
let ready = false;
let accumulator = 0;
let maxFrequency = 1;
let topIds = new Set();
let bottomIds = new Set();
let topEntries = [];
let bottomEntries = [];
let cargoElapsed = 0;
let lastLoadedCount = -1;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ui = Object.fromEntries([
    'play', 'step', 'reset', 'speed', 'speed-value', 'timeline', 'position',
    'processed', 'distinct', 'current', 'progress', 'status', 'inspection',
    'top-list', 'bottom-list', 'top-product', 'bottom-product', 'error', 'cargo-status'
].map(id => [id, document.getElementById(id)]));

async function setup() {
    const container = document.getElementById('canvas-container');
    createCanvas(container.clientWidth, Math.round(container.clientWidth * .6)).parent(container);
    pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
    textFont('monospace');
    try {
        const lines = await loadJSON('./data.json');
        if (!Array.isArray(lines)) throw new Error('Expected data.json to contain an array of lines.');
        values = lines.filter(line => String(line).trim() !== '').map(Number);
        if (!values.length || values.some(id => !Number.isSafeInteger(id))) {
            throw new Error('The input must contain integer IDs, one per line.');
        }
        ids = [...new Set(values)].sort((a, b) => a - b);
        const finalCounts = new Map();
        for (const id of values) finalCounts.set(id, (finalCounts.get(id) ?? 0) + 1);
        maxFrequency = Math.max(...finalCounts.values());
        heights = ids.map(() => 0);
        ui.timeline.max = values.length;
        ready = true;
        updateUI();
    } catch (error) {
        ui.status.textContent = 'Shed inventory missing';
        ui.error.hidden = false;
        ui.error.textContent = `${error.message} Run the day 1 solver first to create its data.json, then reload this page.`;
        noLoop();
    }
}

function draw() {
    background('#24271e');
    if (!ready) return;
    if (running) {
        accumulator += Math.min(deltaTime, 100) * Number(ui.speed.value) / 1000;
        const steps = Math.floor(accumulator);
        if (steps > 0) {
            accumulator -= steps;
            advance(steps);
        }
    }
    const finished = position === values.length;
    if (finished) cargoElapsed += Math.min(deltaTime, 100);
    const loadedCount = finished ? Math.min(6, Math.floor(cargoElapsed / 550)) : 0;
    if (loadedCount !== lastLoadedCount) {
        ui['cargo-status'].textContent = finished
            ? loadedCount === 6 ? 'All six supplies aboard' : `Loading the train · ${loadedCount} / 6`
            : 'Six supplies still to find';
        lastLoadedCount = loadedCount;
    }
    push();
    scale(width / 1000);
    drawShed();
    drawSupplies();
    drawTrain(finished);
    drawLedger(finished);
    pop();
}

function drawShed() {
    noStroke();
    fill('#393427');
    rect(0, 0, 1000, 290);
    for (let x = 0; x < 1000; x += 38) {
        fill(x % 76 === 0 ? '#3d382a' : '#373326');
        rect(x, 0, 37, 290);
        fill('#63503a');
        circle(x + 5, 68, 2);
        circle(x + 5, 250, 2);
    }
    // The open doors reveal the snowy yard behind the shed.
    fill('#1b2b30');
    rect(432, 40, 136, 214);
    fill('#394a46');
    triangle(441, 170, 458, 103, 477, 170);
    triangle(526, 184, 546, 112, 565, 184);
    fill('#9cafa2');
    rect(432, 228, 136, 26);
    const clock = reduceMotion ? 0 : millis() / 1000;
    fill('#dbdfca');
    for (let i = 0; i < 16; i++) {
        circle(440 + (i * 43 % 120), 47 + ((i * 37 + clock * 18) % 176), 2);
    }
    fill('#53432e');
    rect(419, 36, 13, 230);
    rect(568, 36, 13, 230);
    fill('#28291f');
    rect(0, 0, 1000, 28);
    rect(0, 278, 1000, 16);
    stroke('#675137');
    strokeWeight(12);
    line(0, 28, 140, 123);
    line(1000, 28, 860, 123);
    noStroke();
    // Two hanging work lamps and their dusty pools of light.
    for (const x of [225, 775]) {
        stroke('#191e18');
        strokeWeight(3);
        line(x, 20, x, 55);
        noStroke();
        fill(240, 189, 98, 12);
        triangle(x, 61, x - 150, 265, x + 150, 265);
        fill('#c9a15b');
        arc(x, 61, 43, 26, PI, TWO_PI);
        fill('#f1d59a');
        ellipse(x, 61, 32, 7);
    }
    noFill();
    stroke('#aa9b7460');
    strokeWeight(1);
    for (const mirror of [false, true]) {
        push();
        if (mirror) { translate(1000, 0); scale(-1, 1); }
        for (let r = 28; r <= 110; r += 22) arc(0, 28, r * 2, r * 2, 0, HALF_PI);
        for (let a = 0; a <= HALF_PI; a += PI / 10) line(0, 28, cos(a) * 112, 28 + sin(a) * 112);
        pop();
    }
    noStroke();
    fill('#272b21');
    rect(0, 294, 1000, 112);
    stroke('#383b2d');
    for (let y = 304; y < 406; y += 24) line(0, y, 1000, y);
    strokeWeight(1);
    for (let i = 0; i < 32; i++) {
        const x = (i * 137 + sin(clock * .2 + i) * 12) % 1000;
        const y = 45 + (i * 31 + clock * 3) % 230;
        stroke(235, 206, 145, 35);
        point(x, y);
    }
    noStroke();
}

function drawCrate(x, y, w, h, strap = '#b58c53', label = '') {
    stroke('#352c1e');
    strokeWeight(1.5);
    fill('#8b633d');
    rect(x, y, w, h, 2);
    stroke('#aa7e4c');
    line(x + 2, y + h / 2, x + w - 2, y + h / 2);
    stroke(strap);
    strokeWeight(3);
    line(x + 5, y + 3, x + 5, y + h - 3);
    line(x + w - 5, y + 3, x + w - 5, y + h - 3);
    if (label !== '') {
        noStroke();
        fill('#e5d7b6');
        rect(x + w * .17, y + h * .22, w * .66, h * .57, 1);
        fill('#302d22');
        textAlign(CENTER, CENTER);
        textSize(18);
        text(String(label), x + w / 2, y + h / 2);
    }
    noStroke();
}

function drawSupplies() {
    fill('#d2b982');
    textSize(14);
    textAlign(CENTER, CENTER);
    text('COMMON STOCK', 255, 91);
    text('RARE STOCK', 745, 91);
    const slots = [145, 255, 365, 635, 745, 855];
    for (let i = 0; i < 6; i++) {
        const entry = i < 3 ? topEntries[i] : bottomEntries[i - 3];
        const x = slots[i];
        const accent = i < 3 ? '#a7cf9f' : '#e6a18b';
        fill('#51432e');
        rect(x - 39, 242, 78, 8, 1);
        const count = entry ? entry[1] : 0;
        const crateHeight = Math.min(18, 122 / maxFrequency);
        for (let j = 0; j < count; j++) {
            drawCrate(x - 27 + (j % 2 ? 2 : -1), 240 - (j + 1) * crateHeight, 54, crateHeight - 1, accent);
        }
        fill(accent);
        textSize(18);
        textAlign(CENTER, CENTER);
        text(entry ? `ID ${entry[0]}` : 'ID ?', x, 267);
        fill('#d5c4a4');
        textSize(13);
        text(entry ? `${count} ${count === 1 ? 'crate' : 'crates'}` : 'unknown', x, 285);
    }
    // A container currently being checked sits between the two stock areas.
    const bob = running && !reduceMotion ? sin(millis() / 120) * 3 : 0;
    fill('#292d23');
    rect(451, 225, 98, 18, 2);
    fill('#6d6c51');
    for (let x = 460; x < 545; x += 14) circle(x, 231, 10);
    drawCrate(465, 171 + bob, 70, 50, '#ebbd71', position ? values[position - 1] : '?');
    fill('#d9cda9');
    textSize(12);
    textAlign(CENTER, CENTER);
    text('CHECK LABEL', 500, 258);
}

function drawTrain(finished) {
    const cargo = [...topEntries, ...bottomEntries];
    const slots = [145, 255, 365, 635, 745, 855];
    drawElf(183, 331);
    drawElf(941, 337);
    // Sleepers, rails, and an old red locomotive facing the shed exit.
    fill('#625039');
    for (let x = 8; x < 1000; x += 29) rect(x, 389, 16, 16, 1);
    stroke('#9a997c');
    strokeWeight(3);
    line(0, 389, 1000, 389);
    line(0, 401, 1000, 401);
    noStroke();
    fill('#282d26');
    rect(45, 332, 119, 43, 8);
    fill('#9d5140');
    rect(43, 345, 120, 25, 4);
    rect(125, 310, 43, 53, 3);
    fill('#c4ac72');
    rect(119, 304, 55, 7, 2);
    fill('#c7d7bd');
    rect(135, 319, 20, 19, 2);
    fill('#34372b');
    rect(57, 310, 17, 26, 2);
    rect(51, 306, 29, 8, 2);
    fill('#d5ba7b');
    rect(38, 340, 5, 19, 2);
    fill('#733c2c');
    triangle(21, 377, 46, 358, 46, 377);
    textAlign(CENTER, CENTER);
    textSize(12);
    fill('#f3d9a1');
    text('NPR', 102, 357);
    stroke('#a2a083');
    strokeWeight(2);
    for (const x of [64, 101, 144]) {
        fill('#252b24');
        circle(x, 376, 25);
        fill('#ac9862');
        circle(x, 376, 9);
    }
    line(64, 376, 144, 376);
    noStroke();
    const clock = reduceMotion ? 0 : millis() / 1000;
    for (let i = 0; i < 5; i++) {
        const phase = ((clock * .35 + i / 5) % 1);
        fill(191, 193, 163, (1 - phase) * 50);
        ellipse(65 - phase * 25, 301 - phase * 65, 12 + phase * 32, 12 + phase * 22);
    }
    for (let i = 0; i < 6; i++) {
        const x = 196 + i * 121;
        const accent = i < 3 ? '#a7cf9f' : '#e6a18b';
        stroke('#908463');
        strokeWeight(3);
        line(x - 20, 368, x + 104, 368);
        noStroke();
        fill('#55472d');
        rect(x, 346, 103, 26, 2);
        stroke('#a3864d');
        strokeWeight(2);
        for (let y = 351; y < 370; y += 7) line(x + 2, y, x + 101, y);
        for (const wheelX of [x + 20, x + 83]) {
            fill('#252b24');
            stroke('#939174');
            circle(wheelX, 378, 17);
        }
        noStroke();
        const progress = finished ? constrain(cargoElapsed / 550 - i, 0, 1) : 0;
        if (progress > 0 && cargo[i]) {
            const eased = reduceMotion ? 1 : progress * progress * (3 - 2 * progress);
            const crateX = lerp(slots[i] - 25, x + 26, eased);
            const crateY = lerp(174, 315, eased) - sin(eased * PI) * 43;
            drawCrate(crateX, crateY, 51, 30, accent, cargo[i][0]);
        }
        fill(progress === 1 ? accent : '#c6b895');
        textSize(13);
        textAlign(CENTER, CENTER);
        text(progress === 1 && cargo[i] ? `ID ${cargo[i][0]}` : 'AWAITING CARGO', x + 51, 418);
    }
}

function drawElf(x, y) {
    noStroke();
    fill('#22271e');
    rect(x - 9, y - 10, 7, 12, 2);
    rect(x + 2, y - 10, 7, 12, 2);
    fill('#7e9b62');
    rect(x - 11, y - 30, 22, 23, 3);
    fill('#e2bd91');
    circle(x, y - 36, 16);
    triangle(x - 7, y - 36, x - 14, y - 39, x - 7, y - 31);
    triangle(x + 7, y - 36, x + 14, y - 39, x + 7, y - 31);
    fill('#a85743');
    triangle(x - 12, y - 41, x + 8, y - 61, x + 12, y - 41);
    fill('#e7d8b7');
    rect(x - 12, y - 43, 24, 5, 2);
    circle(x + 8, y - 61, 6);
    fill('#302c22');
    circle(x - 3, y - 36, 2);
    circle(x + 3, y - 36, 2);
    fill('#d2b077');
    rect(x - 11, y - 16, 22, 3);
}

function drawLedger(finished) {
    noStroke();
    fill('#1b231f');
    rect(0, 439, 1000, 161);
    fill('#cbb68b');
    textSize(14);
    textAlign(LEFT, CENTER);
    text('THE SHED LEDGER', 32, 459);
    textSize(12);
    textAlign(RIGHT, CENTER);
    fill('#a9ad94');
    text(`${ids.length} ID TYPES · HOVER TO INSPECT`, 970, 459);
    const left = 42;
    const plotWidth = 928;
    const baseline = 570;
    const plotHeight = 91;
    const barWidth = plotWidth / ids.length;
    const currentId = position ? values[position - 1] : null;
    const ease = reduceMotion ? 1 : 1 - Math.exp(-Math.min(deltaTime, 100) / 65);
    strokeWeight(1);
    for (let count = 0; count <= maxFrequency; count += Math.max(1, Math.ceil(maxFrequency / 4))) {
        const y = baseline - count / maxFrequency * plotHeight;
        stroke('#3a4436');
        line(left, y, 970, y);
        noStroke();
        fill('#9da68e');
        textSize(11);
        textAlign(RIGHT, CENTER);
        text(count, left - 9, y);
    }
    noStroke();
    for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        const target = (counts.get(id) ?? 0) / maxFrequency * plotHeight;
        heights[i] += (target - heights[i]) * ease;
        let barColor = '#89967b';
        if (finished && topIds.has(id)) barColor = '#a7cf9f';
        else if (finished && bottomIds.has(id)) barColor = '#e6a18b';
        else if (!finished && id === currentId) barColor = '#ebbd71';
        fill(barColor);
        rect(left + i * barWidth, baseline - heights[i], Math.max(.5, barWidth * .82), heights[i]);
    }
    fill('#a9ad94');
    textSize(11);
    textAlign(LEFT, TOP);
    text(String(ids[0]), left, 579);
    textAlign(RIGHT, TOP);
    text(String(ids[ids.length - 1]), 970, 579);
    textAlign(CENTER, TOP);
    text('CONTAINER IDs IN NUMERIC ORDER', 506, 579);
    const pointerX = mouseX * 1000 / width;
    const pointerY = mouseY * 1000 / width;
    if (pointerX >= left && pointerX < 970 && pointerY >= 479 && pointerY <= baseline) {
        const index = Math.floor((pointerX - left) / barWidth);
        const id = ids[index];
        stroke('#f2e7d4');
        line(left + (index + .5) * barWidth, 479, left + (index + .5) * barWidth, baseline);
        noStroke();
        ui.inspection.textContent = `Container ID ${id}: ${counts.get(id) ?? 0} crates found so far.`;
    } else {
        ui.inspection.textContent = finished
            ? 'Inventory complete. The selected supply IDs are marked in green and coral in the ledger.'
            : 'The elves compare the most and least common labels. Hover over the ledger to inspect any ID.';
    }
}

function advance(steps) {
    const target = Math.min(position + steps, values.length);
    while (position < target) {
        const id = values[position++];
        counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    if (position === values.length) running = false;
    updateUI();
}

function showRanking(list, product, entries) {
    list.replaceChildren();
    for (let i = 0; i < 3; i++) {
        const item = document.createElement('li');
        const id = document.createElement('strong');
        const count = document.createElement('span');
        id.textContent = entries[i] ? entries[i][0] : '—';
        count.textContent = entries[i] ? `${entries[i][1]} ${entries[i][1] === 1 ? 'crate' : 'crates'}` : 'Not found yet';
        item.append(id, count);
        list.append(item);
    }
    product.textContent = entries.length === 3
        ? entries.reduce((result, [id]) => result * BigInt(id), 1n).toLocaleString()
        : '—';
}

function updateUI() {
    // Stable sorts keep the original solver's first-seen order for equal counts.
    const entries = [...counts];
    topEntries = [...entries].sort(([, a], [, b]) => b - a).slice(0, 3);
    bottomEntries = [...entries].sort(([, a], [, b]) => a - b).slice(0, 3);
    topIds = new Set(topEntries.map(([id]) => id));
    bottomIds = new Set(bottomEntries.map(([id]) => id));
    showRanking(ui['top-list'], ui['top-product'], topEntries);
    showRanking(ui['bottom-list'], ui['bottom-product'], bottomEntries);
    ui.processed.textContent = `${position.toLocaleString()} / ${values.length.toLocaleString()}`;
    ui.distinct.textContent = `${counts.size} / ${ids.length}`;
    ui.current.textContent = position ? values[position - 1] : '—';
    ui.progress.textContent = `${Math.floor(position / values.length * 100)}%`;
    ui.timeline.value = position;
    ui.position.textContent = `${position} / ${values.length}`;
    ui.play.textContent = running ? 'Pause search' : position === values.length ? 'Search again' : 'Start search';
    ui.play.disabled = false;
    ui.step.disabled = position === values.length;
    ui.reset.disabled = position === 0;
    ui.timeline.disabled = false;
    ui.status.textContent = position === values.length ? 'Supplies located' : running ? 'Searching the shed' : position ? 'Taking a breather' : 'Ready to search';
    ui.status.classList.toggle('finished', position === values.length);
}

function seek(target) {
    counts = new Map();
    position = 0;
    accumulator = 0;
    cargoElapsed = 0;
    lastLoadedCount = -1;
    advance(target);
}

ui.play.addEventListener('click', () => {
    if (!ready) return;
    if (position === values.length) seek(0);
    running = !running;
    accumulator = 0;
    updateUI();
});
ui.step.addEventListener('click', () => {
    if (!ready) return;
    running = false;
    accumulator = 0;
    advance(1);
});
ui.reset.addEventListener('click', () => {
    if (!ready) return;
    running = false;
    heights.fill(0);
    seek(0);
});
ui.timeline.addEventListener('input', () => {
    if (!ready) return;
    running = false;
    seek(Number(ui.timeline.value));
});
ui.speed.addEventListener('input', () => {
    ui['speed-value'].textContent = `${ui.speed.value} crates / sec`;
});

function windowResized() {
    const container = document.getElementById('canvas-container');
    resizeCanvas(container.clientWidth, Math.round(container.clientWidth * .6));
}
