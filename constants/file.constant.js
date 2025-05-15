const fileProperties = {
    bottle: {
        newFileProps: [
            {
                field: 'images',
                fileType: 'image',
                allowedMimes: 'default',
                isNew: false,
                maxSize: 10 * 1024 * 1024,
                maxNumber: 3,
            },
        ],
        newFilePropsLimits: {
            fileSize: 30 * 1024 * 1024,
            files: 3,
            headerPairs: 20,
        }
    },
    store: {
        newFileProps: [
            {
                field: 'logo',
                fileType: 'image',
                allowedMimes: 'default',
                isNew: false,
                maxSize: 10 * 1024 * 1024,
                maxNumber: 1,
            },
            {
                field: 'banner',
                fileType: 'image',
                allowedMimes: 'default',
                isNew: false,
                maxSize: 10 * 1024 * 1024,
                maxNumber: 1,
            },
        ],
        newFilePropsLimits: {
            fileSize: 10 * 1024 * 1024,
            files: 2,
            headerPairs: 20,
        }
    },
};

export default fileProperties;
