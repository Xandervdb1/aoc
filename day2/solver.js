import { getPuzzleLines, getArguments, colorText } from '../lib/main.js';

const args = getArguments();
const dataFile = new URL('./data.json', import.meta.url);
const lines = await getPuzzleLines(2, dataFile);

const RAINBOW_DICT = ["r", "o", "y", "g", "b", "v"];
let prevChar = "r"; //start at R
let stepsTaken = 0;
if (args['part'] === '1' || !args['part']) {
    lines[0].split("").forEach((char, index) => {
        //char === prevchar
        stepsTaken += getStepsTaken(prevChar, char);
        prevChar = char;
    });
    
    console.log(`${colorText('Part 1: ', 'brightGreen')} ${stepsTaken}`);
}

if (args['part'] === '2' || !args['part']) {
    //build a dict for how much each letter is appearing
    const letterCountDict = new Map();
    
    RAINBOW_DICT.forEach((char) => {
        letterCountDict.set(char, 0);
    });
    lines[0].split("").forEach((char, index) => {
        letterCountDict.set(char, letterCountDict.get(char) + 1);
    });
    stepsTaken = 0;
    prevChar = "r"; //start at R
    let optimalStep = "r";
    while (letterCountDict.get("r") > 0 || letterCountDict.get("o") > 0 || letterCountDict.get("y") > 0 || letterCountDict.get("g") > 0 || letterCountDict.get("b") > 0 || letterCountDict.get("v") > 0) {
        if (letterCountDict.get(optimalStep) === 0) {
            //there's no more optimal step letters left, find the next optimal step
            //get the most optimal step that takes the furstest steps from the prevChar
            let minSteps = -1;
            let skipLetter = optimalStep;
            RAINBOW_DICT.forEach((char) => {
                if (letterCountDict.get(char) !== 0 && char !== skipLetter) {
                    const steps = getStepsTaken(prevChar, char);
                    if (steps > minSteps) {
                        minSteps = steps;
                        optimalStep = char;
                    }
                }
            });
        }
        letterCountDict.set(optimalStep, letterCountDict.get(optimalStep) - 1);
        stepsTaken += getStepsTaken(prevChar, optimalStep);
        prevChar = optimalStep;
    }
}

console.log(`${colorText('Part 2: ', 'brightRed')} ${stepsTaken}`);



function getStepsTaken(prevChar, char) {
    if (char === prevChar) {
        return RAINBOW_DICT.length;
    } else
    //char comes after prev char
    if (RAINBOW_DICT.indexOf(char) > RAINBOW_DICT.indexOf(prevChar)) {
        return RAINBOW_DICT.indexOf(char) - RAINBOW_DICT.indexOf(prevChar);
    } else
    //char comes before prev char
    if (RAINBOW_DICT.indexOf(char) < RAINBOW_DICT.indexOf(prevChar)) {
        return RAINBOW_DICT.length - (RAINBOW_DICT.indexOf(prevChar) - RAINBOW_DICT.indexOf(char));
    }
}