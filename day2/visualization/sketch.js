import { COLORS, NAMES, PALETTE, makeComparison } from './model.js';

const ui = Object.fromEntries([
    'status', 'dataset', 'play', 'step', 'reset', 'speed', 'speed-value',
    'timeline', 'position', 'processed', 'original-distance', 'rearranged-distance',
    'original-total', 'rearranged-total', 'gain', 'original-move', 'rearranged-move',
    'original-explanation', 'rearranged-explanation', 'original-tape', 'rearranged-tape',
    'original-answer', 'rearranged-answer', 'remaining', 'error'
].map(id => [id, document.getElementById(id)]));

let inputProgram = '';
let comparison = null;
let cursor = 0;
let running = false;
let stepTarget = null;
let renderedInstruction = -1;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const examples = { obbvb: 'obbvb', rybryb: 'rybryb', rainbow: 'roygbvroygbvroygbv' };
const capitalize = text => text[0].toUpperCase() + text.slice(1);

function chooseProgram(program) {
    comparison = makeComparison(program);
    cursor = 0;
    running = false;
    stepTarget = null;
    renderedInstruction = -1;
    ui.timeline.max = comparison.length;
    ui['original-total'].textContent = `of ${comparison.original.distance.toLocaleString()} waypoints`;
    ui['rearranged-total'].textContent = `of ${comparison.rearranged.distance.toLocaleString()} waypoints`;
    ui['original-answer'].textContent = comparison.original.distance.toLocaleString();
    ui['rearranged-answer'].textContent = comparison.rearranged.distance.toLocaleString();
    updateUI();
}

function makeTape(element, program, index) {
    element.replaceChildren();
    element.classList.toggle('complete', index === program.length);
    if (index === program.length) {
        element.textContent = 'All instructions complete.';
        return;
    }
    const start = Math.max(0, index - 2);
    for (let i = start; i < Math.min(program.length, start + 16); i++) {
        const letter = document.createElement('span');
        letter.className = `letter${i === index ? ' current' : i < index ? ' past' : ''}`;
        letter.textContent = program[i];
        letter.style.setProperty('--color', PALETTE[program[i]]);
        letter.title = `Instruction ${i + 1}: ${NAMES[program[i]]}`;
        if (i === index) letter.setAttribute('aria-current', 'step');
        element.append(letter);
    }
}

function describeMove(trace, index, prefix) {
    if (index === trace.moves.length) {
        ui[`${prefix}-move`].textContent = 'Program complete';
        ui[`${prefix}-explanation`].textContent = `The robot traveled ${trace.distance.toLocaleString()} waypoints using all ${trace.program.length} instructions.`;
    } else {
        const move = trace.moves[index];
        ui[`${prefix}-move`].textContent = `${capitalize(NAMES[move.from])} to ${NAMES[move.to]} · ${move.steps} ${move.steps === 1 ? 'step' : 'steps'}`;
        ui[`${prefix}-explanation`].textContent = move.steps === 6
            ? `The robot must reach the next ${NAMES[move.to]} waypoint: a full six-step rainbow cycle.`
            : prefix === 'rearranged'
                ? `${capitalize(NAMES[move.to])} gives the furthest move among the colors still available.`
                : `Follow the next ${NAMES[move.to]} instruction, passing ${move.steps - 1} other ${move.steps === 2 ? 'waypoint' : 'waypoints'} along the way.`;
    }
    makeTape(ui[`${prefix}-tape`], trace.program, index);
}

function updateUI() {
    if (!comparison) return;
    const index = Math.floor(cursor);
    const finished = index === comparison.length;
    const originalDistance = comparison.original.positions[index];
    const rearrangedDistance = comparison.rearranged.positions[index];
    ui.processed.textContent = `${index.toLocaleString()} / ${comparison.length.toLocaleString()}`;
    ui['original-distance'].textContent = originalDistance.toLocaleString();
    ui['rearranged-distance'].textContent = rearrangedDistance.toLocaleString();
    const gain = rearrangedDistance - originalDistance;
    ui.gain.textContent = `${gain > 0 ? '+' : ''}${gain.toLocaleString()}`;
    ui.timeline.value = index;
    ui.position.textContent = `${index} / ${comparison.length}`;
    ui.play.textContent = running ? 'Pause' : finished ? 'Run again' : 'Start robots';
    ui.play.disabled = false;
    ui.step.disabled = finished;
    ui.reset.disabled = cursor === 0;
    ui.timeline.disabled = false;
    ui.dataset.disabled = false;
    ui.status.textContent = finished ? 'Field trial complete' : running ? 'Robots at work' : stepTarget !== null ? 'Following one instruction' : cursor ? 'Robots paused' : 'Ready in the fields';
    ui.status.classList.toggle('finished', finished);
    if (index !== renderedInstruction) {
        describeMove(comparison.original, index, 'original');
        describeMove(comparison.rearranged, index, 'rearranged');
        ui.remaining.replaceChildren();
        COLORS.forEach((color, colorIndex) => {
            const cell = document.createElement('div');
            const letter = document.createElement('span');
            const count = document.createElement('strong');
            cell.style.setProperty('--color', PALETTE[color]);
            letter.textContent = color;
            count.textContent = comparison.remaining[index][colorIndex];
            cell.setAttribute('aria-label', `${NAMES[color]}: ${count.textContent} remaining`);
            cell.append(letter, count);
            ui.remaining.append(cell);
        });
        renderedInstruction = index;
    }
}

function seek(target) {
    running = false;
    stepTarget = null;
    cursor = Math.max(0, Math.min(target, comparison.length));
    updateUI();
}

ui.play.addEventListener('click', () => {
    if (!comparison) return;
    if (cursor === comparison.length) cursor = 0;
    stepTarget = null;
    running = !running;
    updateUI();
});
ui.step.addEventListener('click', () => {
    if (!comparison) return;
    running = false;
    stepTarget = Math.min(comparison.length, (stepTarget ?? Math.floor(cursor)) + 1);
    updateUI();
});
ui.reset.addEventListener('click', () => { if (comparison) seek(0); });
ui.timeline.addEventListener('input', () => { if (comparison) seek(Number(ui.timeline.value)); });
ui.speed.addEventListener('input', () => { ui['speed-value'].textContent = `${ui.speed.value} instructions / sec`; });
ui.dataset.addEventListener('change', () => chooseProgram(ui.dataset.value === 'input' ? inputProgram : examples[ui.dataset.value]));

new window.p5(p => {
    p.setup = async () => {
        const container = document.getElementById('canvas-container');
        p.createCanvas(container.clientWidth, Math.round(container.clientWidth * .56)).parent(container);
        p.pixelDensity(Math.min(window.devicePixelRatio || 1, 2));
        p.textFont('monospace');
        try {
            const lines = await p.loadJSON('./data.json');
            if (!Array.isArray(lines) || !lines.length) throw new Error('Expected a cached array of input lines.');
            inputProgram = String(lines[0]).trim();
            if (!inputProgram) throw new Error('The robot program is empty.');
            ui.dataset.options[0].textContent = `Your input · ${inputProgram.length} instructions`;
            chooseProgram(inputProgram);
        } catch (error) {
            ui.status.textContent = 'Robot program unavailable';
            ui.error.hidden = false;
            ui.error.textContent = `${error.message} Run the Day 2 solver to create its data.json, then reload.`;
            p.noLoop();
        }
    };

    p.draw = () => {
        p.background('#1e3538');
        if (!comparison) return;
        const previousIndex = Math.floor(cursor);
        if (running) cursor = Math.min(comparison.length, cursor + Math.min(p.deltaTime, 100) / 1000 * Number(ui.speed.value));
        else if (stepTarget !== null) cursor = Math.min(stepTarget, cursor + Math.min(p.deltaTime, 100) / 400);
        const finishedStep = stepTarget !== null && cursor === stepTarget;
        if (finishedStep) stepTarget = null;
        if (cursor === comparison.length) running = false;
        if (previousIndex !== Math.floor(cursor) || finishedStep) updateUI();
        p.push();
        p.scale(p.width / 1000);
        drawFarm(p);
        drawRoute(p, comparison.original, 326, '#a8d5dc', 'ORIGINAL PROGRAM · PART 1');
        drawRoute(p, comparison.rearranged, 481, '#ebc987', 'ELVES’ REARRANGEMENT · PART 2');
        p.pop();
    };

    p.windowResized = () => {
        const container = document.getElementById('canvas-container');
        p.resizeCanvas(container.clientWidth, Math.round(container.clientWidth * .56));
    };
});

function drawFarm(p) {
    const clock = reduceMotion ? 0 : p.millis() / 1000;
    p.noStroke();
    p.fill('#243b48');
    p.rect(0, 0, 1000, 218);
    // Low clouds drift over the fields; lightning is a steady collector glow.
    for (let i = 0; i < 10; i++) {
        const x = ((i * 127 + clock * 4) % 1200) - 100;
        p.fill(i % 2 ? '#304954' : '#2c434f');
        p.ellipse(x, 32 + i % 3 * 16, 200, 80);
        p.ellipse(x + 54, 28 + i % 3 * 16, 145, 75);
    }
    p.fill('#304d47');
    p.beginShape();
    p.vertex(0, 175); p.vertex(150, 110); p.vertex(300, 170); p.vertex(480, 117);
    p.vertex(670, 174); p.vertex(840, 122); p.vertex(1000, 175); p.vertex(1000, 240); p.vertex(0, 240);
    p.endShape(p.CLOSE);
    p.fill('#3c5943');
    p.rect(0, 179, 1000, 45);
    p.stroke('#54704c');
    p.strokeWeight(2);
    for (let x = -100; x < 1100; x += 38) p.line(x, 222, x + 110, 178);
    p.noStroke();
    // The farm's red barn, greenhouse, and thunder collectors.
    p.fill('#884e43');
    p.rect(637, 123, 123, 80);
    p.fill('#2a3837');
    p.triangle(624, 126, 699, 74, 773, 126);
    p.stroke('#d5c49e');
    p.strokeWeight(3);
    p.line(641, 126, 699, 87); p.line(699, 87, 756, 126);
    p.noStroke();
    p.fill('#463c32'); p.rect(673, 155, 49, 48);
    p.stroke('#c7b394'); p.strokeWeight(2);
    p.line(673, 155, 722, 203); p.line(722, 155, 673, 203);
    p.noStroke(); p.fill('#e9c779'); p.rect(682, 127, 33, 17, 2);
    p.fill('#5f8176'); p.rect(791, 156, 150, 46, 3);
    p.fill('#72928a'); p.triangle(780, 157, 866, 120, 950, 157);
    p.stroke('#b2b99a'); p.strokeWeight(2);
    for (let x = 806; x < 940; x += 25) p.line(x, 151, x, 202);
    p.line(795, 178, 940, 178);
    for (const x of [477, 548]) {
        p.stroke('#9da991'); p.strokeWeight(4); p.line(x, 116, x, 203);
        p.stroke('#e9cb79'); p.strokeWeight(2); p.line(x - 18, 123, x + 18, 123);
        p.line(x - 12, 118, x + 12, 118); p.line(x - 7, 112, x + 7, 112);
        p.noStroke(); p.fill(235, 201, 135, 23); p.circle(x, 112, 42);
        p.stroke('#e9cb79'); p.strokeWeight(3);
        p.line(x + 3, 83, x - 6, 98); p.line(x - 6, 98, x + 5, 98); p.line(x + 5, 98, x - 3, 111);
        p.noStroke(); p.fill('#ad8650'); p.rect(x - 22, 185, 44, 27, 2);
        p.fill('#f0d998'); p.textSize(18); p.textAlign(p.CENTER, p.CENTER); p.text('🌩️', x, 198);
    }
    // A little railway connection back to yesterday's supply train.
    p.stroke('#7e8874'); p.strokeWeight(2); p.line(20, 214, 411, 214);
    p.noStroke(); p.fill('#8a5142'); p.rect(49, 179, 64, 27, 4); p.rect(93, 164, 25, 30, 2);
    p.fill('#d0c096'); p.rect(99, 169, 12, 11); p.fill('#253633'); p.rect(58, 165, 10, 17);
    for (let i = 0; i < 3; i++) {
        const x = 134 + i * 75;
        p.fill('#6c6345'); p.rect(x, 189, 65, 17, 2);
        p.fill('#ac8854'); p.rect(x + 10, 172, 43, 18, 2);
        p.fill('#dcc481'); p.textSize(17); p.textAlign(p.CENTER, p.CENTER); p.text('🌩️', x + 32, 181);
    }
    for (const x of [63, 101, 148, 183, 223, 258, 298, 333]) {
        p.fill('#26312c'); p.circle(x, 207, 13); p.fill('#a7a07c'); p.circle(x, 207, 5);
    }
    p.stroke('#9eb7b4'); p.strokeWeight(1);
    for (let i = 0; i < 75; i++) {
        const x = ((i * 137 + clock * 28) % 1050) - 20;
        const y = (i * 61 + clock * 110) % 220;
        p.stroke(165, 198, 200, 45);
        p.line(x, y, x - 4, y + 11);
    }
    p.noStroke();
    p.fill('#213c35'); p.rect(0, 224, 1000, 169);
    p.fill('#263f36'); p.rect(0, 393, 1000, 167);
    p.fill('#c2d0b1'); p.textSize(13); p.textAlign(p.RIGHT, p.CENTER);
    p.text('FULMINATING FARM · 🌩️ COLLECTION STATION', 973, 23);
}

function drawRoute(p, trace, y, accent, label) {
    const index = Math.floor(cursor);
    const fraction = cursor - index;
    const move = trace.moves[Math.min(index, trace.moves.length - 1)];
    const worldPosition = index === trace.moves.length
        ? trace.distance
        : trace.positions[index] + trace.moves[index].steps * fraction;
    const camera = Math.max(0, worldPosition - 5);
    const toScreen = waypoint => 70 + (waypoint - camera) * 51;
    const clock = reduceMotion ? 0 : p.millis() / 1000;
    p.fill(accent); p.noStroke(); p.textSize(15); p.textAlign(p.LEFT, p.CENTER);
    p.text(label, 30, y - 78);
    p.fill('#bad0bd'); p.textSize(13); p.textAlign(p.RIGHT, p.CENTER);
    p.text(`DISTANCE ${Math.floor(worldPosition).toLocaleString()}`, 970, y - 78);
    p.stroke('#5a6650'); p.strokeWeight(14); p.line(0, y + 22, 1000, y + 22);
    p.stroke('#87906c'); p.strokeWeight(2); p.line(0, y + 18, 1000, y + 18);
    p.noStroke();
    const first = Math.max(0, Math.floor(camera) - 1);
    for (let waypoint = first; waypoint < first + 23; waypoint++) {
        const x = toScreen(waypoint);
        if (x < -20 || x > 1020) continue;
        const color = COLORS[waypoint % 6];
        const isTarget = index < trace.moves.length && waypoint === trace.moves[index].end;
        if (isTarget) {
            p.fill(`${PALETTE[color]}22`); p.circle(x, y - 15, 44);
            p.noFill(); p.stroke(PALETTE[color]); p.strokeWeight(1); p.circle(x, y - 15, 37); p.noStroke();
        }
        p.stroke('#aeb394'); p.strokeWeight(2); p.line(x, y - 7, x, y + 16); p.noStroke();
        p.fill(PALETTE[color]); p.circle(x, y - 18, 24);
        p.fill('#22312a'); p.textSize(15); p.textAlign(p.CENTER, p.CENTER); p.text(color, x, y - 18);
        p.fill('#a3b69e'); p.textSize(11); p.text(waypoint, x, y + 44);
        // New sprouts appear behind each robot's watering attachment.
        if (waypoint < worldPosition - .7) {
            p.stroke('#83b78a'); p.strokeWeight(2);
            p.line(x + 15, y + 6, x + 15, y - 1);
            p.line(x + 15, y + 3, x + 9, y - 1); p.line(x + 15, y + 1, x + 20, y - 4); p.noStroke();
        }
    }
    if (move) {
        const x1 = toScreen(move.start);
        const x2 = toScreen(move.end);
        p.stroke(accent); p.strokeWeight(1.5);
        p.line(x1, y - 55, x2, y - 55); p.line(x1, y - 59, x1, y - 50); p.line(x2, y - 59, x2, y - 50);
        p.noStroke(); p.fill(accent); p.textSize(13); p.textAlign(p.CENTER, p.CENTER);
        p.text(`${move.steps} ${move.steps === 1 ? 'step' : 'steps'}${move.steps === 6 ? ' · full cycle' : ''}`, (x1 + x2) / 2, y - 65);
    }
    drawRobot(p, toScreen(worldPosition), y, accent, running || stepTarget !== null, clock);
}

function drawRobot(p, x, y, accent, moving, clock) {
    p.noStroke(); p.fill('#172c28'); p.ellipse(x, y + 23, 76, 11);
    p.fill('#192c29'); p.rect(x - 29, y + 2, 58, 19, 8);
    p.stroke('#829b89'); p.strokeWeight(1.5);
    for (const wheelX of [x - 18, x, x + 18]) {
        p.fill('#2d4840'); p.circle(wheelX, y + 11, 12);
        const rotation = moving && !reduceMotion ? clock * 12 : 0;
        p.line(wheelX, y + 11, wheelX + p.cos(rotation) * 4, y + 11 + p.sin(rotation) * 4);
    }
    p.noStroke(); p.fill(accent); p.rect(x - 27, y - 21, 54, 28, 6);
    p.fill('#355454'); p.rect(x - 15, y - 17, 30, 16, 5);
    p.fill('#d5f0cf'); p.circle(x - 6, y - 9, 4); p.circle(x + 6, y - 9, 4);
    p.stroke('#b4c7a6'); p.strokeWeight(2); p.line(x + 8, y - 22, x + 8, y - 33);
    p.noStroke(); p.fill('#e6c775'); p.circle(x + 8, y - 34, 6);
    p.fill('#769a99'); p.rect(x - 37, y - 16, 13, 23, 4);
    p.stroke('#94c5d3'); p.strokeWeight(3); p.line(x - 35, y + 5, x - 45, y + 10); p.noStroke();
    if (moving) {
        p.fill('#9eced4');
        for (let i = 0; i < 4; i++) {
            const drop = ((reduceMotion ? .5 : clock * 3) + i / 4) % 1;
            p.ellipse(x - 45 - drop * 9, y + 12 + drop * 11, 2.5, 4);
        }
    }
}
