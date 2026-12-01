import fs from 'fs';
import getPuzzleInput from './getPuzzleInput.js';
import getLines from './getLines.js';

const getPuzzleLines = async (day, dataFile) => {
    if (fs.existsSync(dataFile)) {
        return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    }

    const input = await getPuzzleInput(day);
    const lines = getLines(input);
    fs.writeFileSync(dataFile, JSON.stringify(lines), 'utf8');
    return lines;
};

export default getPuzzleLines;
