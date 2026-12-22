/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */

import {handleJsonOrError} from "../utils/fetch";

export const fetchLibraryInfos = () => {
    return fetch('http://localhost:8080/api/library/infos')
        .then(handleJsonOrError);
};

export const fetchLibraryPacks = () => {
    return fetch('http://localhost:8080/api/library/packs')
        .then(handleJsonOrError);
};

// Read library packs one by one as the server sends them (newline-delimited JSON).
// Calls onPack(pack) for each pack and resolves once the server says it is done.
export const streamLibraryPacks = async (onPack) => {
    const response = await fetch('http://localhost:8080/api/library/packs/stream');
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(response.statusText + ': ' + errorText);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let done = false;
    const handleLine = (line) => {
        if (!line.trim()) {
            return;
        }
        const message = JSON.parse(line);
        if (message.error !== undefined) {
            throw new Error(message.error);
        } else if (message.done) {
            done = true;
        } else {
            onPack(message);
        }
    };
    for (;;) {
        const { value, done: streamEnded } = await reader.read();
        if (streamEnded) {
            break;
        }
        buffer += decoder.decode(value, { stream: true });
        let newline;
        while ((newline = buffer.indexOf('\n')) >= 0) {
            handleLine(buffer.slice(0, newline));
            buffer = buffer.slice(newline + 1);
        }
    }
    handleLine(buffer + decoder.decode());
    if (!done) {
        throw new Error('Library packs stream ended unexpectedly');
    }
};

export const downloadFromLibrary = async (uuid, path) => {
    return await fetch('http://localhost:8080/api/library/download', {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({uuid, path})
    });
};

export const uploadToLibrary = async (uuid, path, packData, progressHandler) => {
    return new Promise((resolve, reject) => {
        let xhr = new XMLHttpRequest();
        if (xhr.upload) {
            xhr.upload.onprogress = progressHandler;
        }
        xhr.onload = () => {
            console.log('xhr upload complete: ' + JSON.parse(xhr.responseText));
            resolve(JSON.parse(xhr.responseText));
        };
        xhr.open('post', 'http://localhost:8080/api/library/upload', true);
        let formData = new FormData();
        formData.append("uuid", uuid);
        formData.append("path", path);
        formData.append("pack", packData);
        xhr.send(formData);
    });
};

export const convertInLibrary = async (uuid, path, format, allowEnriched) => {
    return await fetch('http://localhost:8080/api/library/convert', {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({uuid, path, format, allowEnriched})
    })
        .then(handleJsonOrError);
};

export const removeFromLibrary = (path) => {
    return fetch('http://localhost:8080/api/library/remove', {
        method: "POST",
        headers: { "Content-Type" : "application/json" },
        body: JSON.stringify({path})
    })
        .then(handleJsonOrError);
};
