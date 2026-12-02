export const COLORS = ['r', 'o', 'y', 'g', 'b', 'v'];
export const NAMES = { r: 'red', o: 'orange', y: 'yellow', g: 'green', b: 'blue', v: 'violet' };
export const PALETTE = { r: '#ee7777', o: '#eeb36c', y: '#e5d97d', g: '#97c99b', b: '#83b9e8', v: '#c4a0e3' };

export function getDistance(from, to) {
    const distance = (COLORS.indexOf(to) - COLORS.indexOf(from) + 6) % 6;
    return distance === 0 ? 6 : distance;
}

function trace(program) {
    const positions = [0];
    const moves = [];
    let from = 'r';
    for (const to of program) {
        const steps = getDistance(from, to);
        const start = positions[positions.length - 1];
        moves.push({ from, to, steps, start, end: start + steps });
        positions.push(start + steps);
        from = to;
    }
    return { program, positions, moves, distance: positions[positions.length - 1] };
}

export function makeComparison(program) {
    if (typeof program !== 'string' || /[^roygbv]/.test(program)) {
        throw new Error('The program must contain only r, o, y, g, b, and v.');
    }
    const totals = COLORS.map(color => [...program].filter(letter => letter === color).length);
    const counts = totals.slice();
    const remaining = [counts.slice()];
    const rearranged = [];
    let current = 0;
    // Follow the stated rule: choose the furthest reachable color still available.
    while (rearranged.length < program.length) {
        for (let steps = 6; steps >= 1; steps--) {
            const next = (current + steps) % 6;
            if (counts[next] > 0) {
                rearranged.push(COLORS[next]);
                counts[next]--;
                remaining.push(counts.slice());
                current = next;
                break;
            }
        }
    }
    return {
        original: trace(program),
        rearranged: trace(rearranged.join('')),
        remaining,
        totals,
        length: program.length
    };
}
