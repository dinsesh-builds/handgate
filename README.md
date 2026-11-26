# HandGate

A small JavaScript library for MediaPipe hand landmarks. It smooths jitter, gates on model confidence and extracts the same 63 features my ASL classifier uses.

No build step. No dependency. It works in a browser script tag and in Node for tests.

## Live demo

https://dinsesh-builds.github.io/handgate/

The demo needs webcam permission. Frames stay on the device.

## Try it

```html
<script src="handgate.js"></script>
<script>
  var gate = new HandGate.HandGate({ threshold: 35, minCount: 4 });
  var result = gate.update(landmarks, confidence, Date.now());
  if (result.valid && result.confident) {
    console.log(result.features.length); // 63
  }
  var letter = gate.push('K'); // null until four of seven frames agree
</script>
```

`update(landmarks, confidence, time)` returns smoothed landmarks, 63 features, a confidence flag and a validity flag. `push(label)` returns a stable label once enough recent frames agree.

## Why I made it

In the ASL demo, raw landmarks jumped between frames. A motion buffer helped a little, but a shaky hand still typed letters. Two changes made the biggest difference:

- A One Euro filter over each landmark coordinate. It follows fast motion while damping small jitter.
- A confidence gate before a letter is accepted, combined with a majority of recent frames.

I pulled those two ideas out of the demo so other MediaPipe projects can use them without copying my whole app.

## API

| Function | What it does |
| --- | --- |
| `oneEuro(value, previous, previousDerivative, dt, minCutoff, beta, dCutoff)` | Filters one number |
| `createFilter(options)` | Returns a reusable multi coordinate filter |
| `confidenceGate(score, threshold)` | Returns true when the score passes |
| `majorityGate(buffer, minCount)` | Returns the most common label once it has enough votes |
| `extractFeatures(landmarks)` | Returns 63 numbers, or null for bad input |
| `HandGate` | Combines all of the above |

`extractFeatures` matches `create_dataset.py` in the ASL repo. All three of dataset creation, Python inference and browser inference must use the same feature order. If you change one, change all three.

## Run the tests

```bash
npm test
node --check handgate.js
```

Five tests. They cover jitter reduction, the confidence threshold, majority voting, the 63 feature shape and the combined class.

## Limits

A filter cannot rescue landmarks MediaPipe failed to find. Touching fingers and back of hand poses still break tracking. This is a guard, not a fix.

The confidence value comes from your model. If your model does not expose probabilities, the gate will reject everything. The default threshold of 35 is a starting point, not a calibrated number.

The demo loads MediaPipe from a CDN. That means it needs network on first load, even though camera frames are never uploaded.

## Related

[asl-sign-language](https://github.com/dinsesh-builds/asl-sign-language) is the project this came from.

## License

MIT. See [LICENSE](LICENSE).
