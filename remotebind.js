(function() {
    function _requestBinding(js) {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', 'http://127.0.0.1:7693/requestBinding?code=' + encodeURIComponent(js), false);
        xhr.send();
        if(xhr.getResponseHeader('content-type') != 'application/json') {
            throw new Error('Invalid response!');
        }
        return _createBoundObject(JSON.parse(xhr.responseText));
    }
    function _createBoundObject(obj) {
        if(obj.type == 'undefined') {
            return undefined;
        }
        if(obj.type == 'object' && obj.value == null) {
            return null;
        }
        if(obj.type == 'Uint8Array') {
            return new Uint8Array(obj.value);
        }
        if(obj.type == 'Uint8ClampedArray') {
            return new Uint8ClampedArray(obj.value);
        }
        if(obj.type == 'Uint16Array') {
            return new Uint16Array(obj.value);
        }
        if(obj.type == 'Uint32Array') {
            return new Uint32Array(obj.value);
        }
        if(obj.type == 'function') {
            return function _bound() {
                var xhr = new XMLHttpRequest();
                xhr.open('GET', 'http://127.0.0.1:7693/call?id=' + encodeURIComponent(obj.id) + '&args=' + encodeURIComponent(JSON.stringify(Array.from(arguments).map(arg => {
                    if(arg instanceof Uint8Array) {
                        return {
                            type: 'Uint8Array',
                            value: Array.from(arg)
                        }
                    }
                    if(arg instanceof Uint8ClampedArray) {
                        return {
                            type: 'Uint8ClampedArray',
                            value: Array.from(arg)
                        }
                    }
                    if(arg instanceof Uint16Array) {
                        return {
                            type: 'Uint16Array',
                            value: Array.from(arg)
                        }
                    }
                    if(arg instanceof Uint32Array) {
                        return {
                            type: 'Uint32Array',
                            value: Array.from(arg)
                        }
                    }
                    return {type: typeof arg, value: arg};
                }))), false);
                xhr.send();
                if(xhr.getResponseHeader('content-type') != 'application/json') {
                    throw new Error('Invalid response!');
                }
                return _createBoundObject(JSON.parse(xhr.responseText));
            }
        }
        if(obj.type == 'object') {
            var o = {};
            for(var i = 0; i < obj.children.length; i++) {
                Object.defineProperty(o, obj.children[i].name, {
                    configurable: true,
                    writable: true,
                    value: _createBoundObject(obj.children[i])
                });
            }
            return o;
        }
        return obj.value;
    }
    window.require = function require(mod) {
        if(typeof mod != 'string') {
            throw new TypeError('The module name is not a string!')
        }
        return _requestBinding('require(' + JSON.stringify(mod) + ')');
    };
    window.__dirname = _requestBinding('__dirname');
    window.__filename = _requestBinding('__filename');
    window.process = _requestBinding('process');
})();