const getArguments = () => {
    const args = process.argv.slice(2);
    const parsedArgs = {};
    args.forEach((arg, index) => {
        if (arg.startsWith('--')) {
            const key = arg.split('=')[0].slice(2);
            const value = arg.split('=')[1];
            parsedArgs[key] = value;
        }
    });

    let validate = (parsedArgs) => {
        if (parsedArgs['part'] && !['1', '2'].includes(parsedArgs['part'])) {
            console.error("Invalid value for --part. Valid values are: 1, 2");
            process.exit(1);
        }
    };
    
    validate(parsedArgs);
    return parsedArgs;
}

export default getArguments;