const fileProperties = {
    product: {
        newFileProps: [
            {
                field: 'image',
                fileType: 'image',
                allowedMimes: 'default',
                isNew: false,
                maxSize: 10 * 1024 * 1024,
                maxNumber: 1,
            },
            {
                field: 'gallery',
                fileType: 'image',
                allowedMimes: 'default',
                isNew: false,
                maxSize: 10 * 1024 * 1024,
                maxNumber: 10,
            },
        ],
        newFilePropsLimits: {
            fileSize: 110 * 1024 * 1024,
            files: 11,
            headerPairs: 20,
        }
    },
    
};

export default fileProperties;
