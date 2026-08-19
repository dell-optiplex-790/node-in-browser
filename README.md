# Node.js in the Browser

## About
This is a Node.js project that exposes (synchronous) Node.js APIs by using a custom wrapper.

## How to use
1. Run `node remotesvr.js` on your computer (it isn't a virus by itself but it *could* be exploited by bad actors, don't go to untrusted sites while you have this running!)
2. Put `remotebind.js` into your web application (a demo is at http://localhost:7693/)
3. You should be able to call Node APIs like `require()` from your web browser **as long as they're synchronous**

## Are you actually serious?
Yes, I'm being serious. If you run `node remotesvr.js` off of your computer, you expose a custom API that allows client-side JS to use (synchronous) Node.js APIs.

## "This is a security risk!"
If you want to say that, *just don't use the project*! I'm not forcing you to use it.

**WARNING:** Never expose port 7693, otherwise anything could happen to your PC and whatever happens to it is not under your control!

## Limitations
1. Promises do not function
2. You cannot use callback-based APIs or define any functions in `node:vm` as the wrapper does not transmit JavaScript functions
3. You need to use `vm.runInNewContext()` as VM context objects aren't transferred properly
4. Node buffers are translated into `Uint8Array`
5. `crypto.Hash` objects are not transferred properly, meaning that you have to use the Web Crypto API for hashing instead