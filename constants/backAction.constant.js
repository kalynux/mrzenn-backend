const action = {
    addResi: 'add_residence',
    updateResi: 'update_residence',
    updateResiPubState: 'update_residence_publish_state',
    updateResiActState: 'update_residence_active_state',
    deleteResi: 'delete_residence',
    getResi: 'get_residence',
    getEntResi: 'get_ent_residences',
    getMyResi: 'get_my_residences',
    getResiList: 'get_residences_list',
};

const endPoint = {
    account: {
        auth: '/auth-user',
        register: '/register',
        login: '/login',
        social: {
            google: '/social/google',
            facebook: '/social/facebook',
        },
        socialCallback: {
            google: '/google/callback',
            facebook: '/facebook/callback',
        },
    },
    resi: {
        add: '/add/residence',
        update: '/update/residence',
        updateState: '/update/residence_state',
        delete: '/delete/residence',
        getAResi: '/residence/',
        getEntResi: '/ent/residences',
        getMyResi: '/my/residences',
        getResiList: '/residences',
        count: '/count/residences',
    },
};
