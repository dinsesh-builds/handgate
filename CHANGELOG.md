# Changelog

## v0.1.0

First version.

- One Euro filter for landmark coordinates.
- Confidence gate and majority vote.
- 63 feature extraction matching the ASL dataset script.
- Browser demo with a light and dark theme.
- Five Node tests and a no build step setup.

Two bugs came out of testing. The filter turned arrays into plain objects, which broke feature extraction. The demo created the library before deferred scripts had loaded. Both are fixed.
