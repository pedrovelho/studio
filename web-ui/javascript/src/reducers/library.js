/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import {sortPacks} from '../utils/packs';

// Merge packs (one entry per pack file) into the library's groups of packs by UUID
const mergePacks = (groups, packs) => {
    const byUuid = new Map(groups.map(group => [group.uuid, group]));
    packs.forEach(pack => {
        const group = byUuid.get(pack.uuid);
        if (!group) {
            byUuid.set(pack.uuid, { uuid: pack.uuid, packs: [pack] });
        } else if (!group.packs.some(p => p.path === pack.path)) {
            byUuid.set(pack.uuid, {
                ...group,
                // Sort packs by timestamp descending
                packs: [...group.packs, pack].sort((a, b) => b.timestamp - a.timestamp)
            });
        }
    });
    return sortPacks([...byUuid.values()]);
};

const initialState = {
    metadata: null,
    packs: [],
    loading: false
};

const library = (state = initialState, action) => {
    switch (action.type) {
        case 'SET_LIBRARY':
            return { ...state, metadata: action.metadata, packs: action.packs };
        case 'ADD_LIBRARY_PACKS':
            return { ...state, packs: mergePacks(state.packs, action.packs) };
        case 'SET_LIBRARY_LOADING':
            return { ...state, loading: action.loading };
        default:
            return state
    }
};

export default library;
