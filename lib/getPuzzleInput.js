import dotenv from 'dotenv';

dotenv.config({
    path: new URL('../.env', import.meta.url),
    quiet: true
});

const getPuzzleInput = async (day) => {
    let getURL = `https://adventofcode.com/2026/day/${day}/input`;

    let response = await fetch(getURL, {
        method: 'GET',
        headers: {
            'Cookie': `session=${process.env.AOC_SESSION}`
        }
    });
    let data = await response.text();
    return data;
}

export default getPuzzleInput;