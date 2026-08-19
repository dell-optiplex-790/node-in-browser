var http = require('http');
var crypto = require('crypto');

var objStore = {[-1]: {
    type: 'undefined',
    children: [],
    id: -1,
    name: '',
    getter: () => {}
}, [-2]: {
    type: 'circular',
    children: [],
    id: -2,
    name: '',
    getter: () => {}
}}, latestID = 0;

function createBinding(x, n, r, p) {
    if(r > 970) {
        return -1;
    }

    if(typeof p == 'function' && x() == p()) {
        console.log('circular!');
        throw -2;
    }
    
    var ref = ++latestID;
    if(x() instanceof Uint8Array || x() instanceof Buffer) {
        objStore[ref] = {
            type: 'Uint8Array',
            children: [],
            id: ref,
            name: null,
            getter: x,
            value: Array.from(x())
        };
        return ref;
    }
    if(x() instanceof Uint8ClampedArray) {
        objStore[ref] = {
            type: 'Uint8ClampedArray',
            children: [],
            id: ref,
            name: null,
            getter: x,
            value: Array.from(x())
        };
        return ref;
    }
    if(x() instanceof Uint16Array) {
        objStore[ref] = {
            type: 'Uint16Array',
            children: [],
            id: ref,
            name: null,
            getter: x,
            value: Array.from(x())
        };
        return ref;
    }
    if(x() instanceof Uint32Array) {
        objStore[ref] = {
            type: 'Uint32Array',
            children: [],
            id: ref,
            name: null,
            getter: x,
            value: Array.from(x())
        };
        return ref;
    }
    if(x() instanceof Array) {
        objStore[ref] = {
            type: 'Array',
            children: [],
            id: ref,
            name: null,
            getter: x,
            value: x()
        };
        return ref;
    }
    var keys = [], proto = x();

    if(typeof x() == 'object' && x() != null) {
        keys = Object.keys(proto || {});
        while(typeof proto != 'undefined' && proto != null) {
            proto = Object.getPrototypeOf(proto);
            if(!(typeof proto != 'undefined' && proto != null)) {
                break;
            }
            keys = [...keys, ...Object.keys(proto)];
        }
    }
    var val = x();
    function cleanObject(val, r) {
        if(r > 970) {
            return;
        }
        if(typeof val == 'object' && val != null) {
            if(val.win32) {
                delete val.win32;
            }
            if(val.posix) {
                delete val.posix;
            }
            var valKeys = Object.keys(val);
            for(var i = 0; i < valKeys.length; i++) {
                try {
                    if(val[valKeys[i]] == val) {
                        delete val[valKeys[i]];
                    } else if(typeof val[valKeys[i]] == 'object' && val[valKeys[i]] != null && val[valKeys[i]] != val) {
                        cleanObject(val[valKeys[i]], (r || 0) + 1);
                    }
                } catch {}
            }
        }
    }
    cleanObject(val);
    objStore[ref] = {
        type: typeof x(),
        children: typeof x() == 'object' ? keys.map(e => {
            try {
                return objStore[createBinding(function() {
                    return x()[e];
                }, e, (r || 0) + 1, function() {
                    return x();
                })];
            } catch(err) {
                return objStore[err];
            }
        }) : [],
        id: ref,
        name: n || null,
        getter: x,
        value: val
    };
    return ref;
}

function parseArgs(args) {
    var realArgs = [];
    for(var i = 0; i < args.length; i++) {
        if(args[i].type == 'undefined') {
            realArgs.push(undefined);
        } else if(args[i].type == 'object' && args[i].value == null) {
            realArgs.push(null);
        } else if(args[i].type == 'Uint8Array') {
            realArgs.push(new Uint8Array(args[i].value));
        } else if(args[i].type == 'Uint8ClampedArray') {
            realArgs.push(new Uint8ClampedArray(args[i].value));
        } else if(args[i].type == 'Uint16Array') {
            realArgs.push(new Uint16Array(args[i].value));
        } else if(args[i].type == 'Uint32Array') {
            realArgs.push(new Uint32Array(args[i].value));
        } else {
            realArgs.push(args[i].value);
        }
    }
    return realArgs;
}

http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Keep-Alive', 'timeout=1');
    res.setHeader('Cache-Control', 'no-store');
    function sendJSON(resp) {
        res.setHeader('Content-Length', JSON.stringify(resp).length);
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(resp));
    }
    function sendText(resp, type) {
        res.setHeader('Content-Length', resp.length);
        res.setHeader('Content-Type', type || 'text/plain');
        res.end(resp);
    }
    var parsed = new URL(req.url, 'http://localhost:7693/');
    if(parsed.pathname == '/requestBinding' && parsed.searchParams.get('code')) {
        return (function(code) {
            try {
                var obj = eval(code);
            } catch(err) {
                var binding = objStore[createBinding(function() {
                    return {
                        ...err
                    };
                })];
                binding.type = 'error';
                return sendJSON(binding);
            }
            var binding = objStore[createBinding(function() {
                return obj;
            })];
            sendJSON(binding);
        })(parsed.searchParams.get('code'), res);
    }
    if(parsed.pathname == '/call' && parsed.searchParams.get('id') && objStore[Number(parsed.searchParams.get('id'))] && objStore[Number(parsed.searchParams.get('id'))].type == 'function') {
        return (function() {
            var a = parsed.searchParams.get('args') || '[]', args = [];
            try {
                args = JSON.parse(a);
            } catch {
                sendJSON(objStore[-1]);
                return;
            }
            try {
                var obj = objStore[Number(parsed.searchParams.get('id'))].getter().apply(null, parseArgs(args));
            } catch(err) {
                var binding = objStore[createBinding(function() {
                    return {
                        ...err
                    };
                })];
                binding.type = 'error';
                return sendJSON(binding);
            }
            var binding = objStore[createBinding(function() {
                return obj;
            })];
            sendJSON(binding);
        })();
    }
    if(parsed.pathname == '/') {
        return sendText(require('fs').readFileSync('index.html', 'utf8'), 'text/html');
    } else if(parsed.pathname == '/remotebind.js') {
        return sendText(require('fs').readFileSync('remotebind.js', 'utf8'), 'application/javascript');
    }
    sendText('404');
}).listen(7693, '127.0.0.1');