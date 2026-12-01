import { getPuzzleLines, getArguments, colorText } from '../lib/main.js';

const args = getArguments();
const dataFile = new URL('./data.json', import.meta.url);
const lines = await getPuzzleLines(1, dataFile);

let countsById = new Map();
for (let line of lines) {
    if (line.trim() === '') continue;
    line = parseInt(line);
    countsById.set(line, (countsById.get(line) ?? 0) + 1);
}

if (args['part'] === '1' || !args['part']) {
    const topIds = [...countsById]
        .sort(([, countA], [, countB]) => countB - countA)
        .slice(0, 3)
        .map(([id]) => id);
    console.log(`${colorText('Part 1: ', 'brightGreen')} ${topIds[0] * topIds[1] * topIds[2]}`);
}

if (args['part'] === '2' || !args['part']) {
    const bottomIds = [...countsById]
        .sort(([, countA], [, countB]) => countA - countB)
        .slice(0, 3)
        .map(([id]) => id);
    console.log(`${colorText('Part 2: ', 'brightRed')} ${bottomIds[0] * bottomIds[1] * bottomIds[2]}`);
}
