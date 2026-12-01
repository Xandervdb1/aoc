const colorCodes = {
    default: 39,
    black: 30,
    red: 31,
    green: 32,
    yellow: 33,
    blue: 34,
    magenta: 35,
    cyan: 36,
    white: 37,
    brightBlack: 90,
    gray: 90,
    brightRed: 91,
    brightGreen: 92,
    brightYellow: 93,
    brightBlue: 94,
    brightMagenta: 95,
    brightCyan: 96,
    brightWhite: 97
};

const colorText = (text, color = 'default') => {
    if (!Object.hasOwn(colorCodes, color)) {
        throw new Error(`Unknown color: ${color}`);
    }

    return `\x1b[${colorCodes[color]}m${text}\x1b[0m`;
};

export default colorText;
