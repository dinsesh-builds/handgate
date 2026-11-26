(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.HandGate = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  function alpha(cutoff, dt) {
    var tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  function oneEuro(value, previous, previousDerivative, dt, minCutoff, beta, dCutoff) {
    if (!(dt > 0)) return { value: value, derivative: previousDerivative || 0 };
    var slope = (value - previous) / dt;
    var derivative = (previousDerivative || 0) + alpha(dCutoff, dt) * (slope - (previousDerivative || 0));
    var cutoff = minCutoff + beta * Math.abs(derivative);
    var filtered = previous + alpha(cutoff, dt) * (value - previous);
    return { value: filtered, derivative: derivative };
  }

  function createFilter(options) {
    var settings = options || {};
    var minCutoff = settings.minCutoff || 1.0;
    var beta = typeof settings.beta === "number" ? settings.beta : 0.007;
    var dCutoff = settings.dCutoff || 1.0;
    var previousPoint = null;
    var previousTime = null;
    var derivatives = null;

    function filter(point, time) {
      var now = typeof time === "number" ? time : Date.now();
      if (!point || typeof point !== "object") return point;
      var isArray = Array.isArray(point);

      if (!previousPoint || previousTime === null || now <= previousTime) {
        previousPoint = isArray ? point.slice() : Object.assign({}, point);
        previousTime = now;
        derivatives = {};
        Object.keys(point).forEach(function (key) {
          if (typeof point[key] === "number") derivatives[key] = 0;
        });
        return isArray ? point.slice() : Object.assign({}, point);
      }

      var dt = (now - previousTime) / 1000;
      var result = isArray ? new Array(previousPoint.length) : {};
      Object.keys(previousPoint).forEach(function (key) {
        if (typeof previousPoint[key] !== "number") {
          result[key] = point[key];
          return;
        }
        var out = oneEuro(
          point[key],
          previousPoint[key],
          derivatives[key],
          dt,
          minCutoff,
          beta,
          dCutoff
        );
        result[key] = out.value;
        derivatives[key] = out.derivative;
      });
      previousPoint = isArray ? result.slice() : Object.assign({}, result);
      previousTime = now;
      return result;
    }

    return {
      filter: filter,
      reset: function () {
        previousPoint = null;
        previousTime = null;
        derivatives = null;
      }
    };
  }

  function confidenceGate(confidence, threshold) {
    if (typeof confidence !== "number" || !isFinite(confidence)) return false;
    return confidence >= (typeof threshold === "number" ? threshold : 35);
  }

  function majorityGate(buffer, minCount) {
    if (!Array.isArray(buffer) || buffer.length === 0) return null;
    var counts = {};
    buffer.forEach(function (item) {
      counts[item] = (counts[item] || 0) + 1;
    });
    var best = null;
    var bestCount = 0;
    Object.keys(counts).forEach(function (key) {
      if (counts[key] > bestCount) {
        best = key;
        bestCount = counts[key];
      }
    });
    return bestCount >= (minCount || 4) ? best : null;
  }

  function extractFeatures(landmarks) {
    if (!Array.isArray(landmarks) || landmarks.length !== 21) return null;
    var xs = landmarks.map(function (point) { return point.x; });
    var ys = landmarks.map(function (point) { return point.y; });
    if (xs.some(function (v) { return typeof v !== "number" || !isFinite(v); })) return null;
    if (ys.some(function (v) { return typeof v !== "number" || !isFinite(v); })) return null;

    var xMin = Math.min.apply(null, xs);
    var xMax = Math.max.apply(null, xs);
    var yMin = Math.min.apply(null, ys);
    var yMax = Math.max.apply(null, ys);
    var xSpan = (xMax - xMin) || 1e-6;
    var ySpan = (yMax - yMin) || 1e-6;

    var features = [];
    landmarks.forEach(function (point) {
      features.push((point.x - xMin) / xSpan);
      features.push((point.y - yMin) / ySpan);
    });
    var wrist = landmarks[0];
    landmarks.forEach(function (point) {
      var dx = (point.x - wrist.x) / xSpan;
      var dy = (point.y - wrist.y) / ySpan;
      features.push(Math.sqrt(dx * dx + dy * dy));
    });
    return features;
  }

  function HandGate(options) {
    var settings = options || {};
    this.filter = createFilter(settings);
    this.threshold = typeof settings.threshold === "number" ? settings.threshold : 35;
    this.buffer = [];
    this.minCount = settings.minCount || 4;
    this.bufferSize = settings.bufferSize || 7;
  }

  HandGate.prototype.update = function (landmarks, confidence, time) {
    var smoothed = this.filter.filter(landmarks, time);
    var features = extractFeatures(smoothed);
    return {
      landmarks: smoothed,
      features: features,
      confident: confidenceGate(confidence, this.threshold),
      valid: !!features
    };
  };

  HandGate.prototype.push = function (label) {
    if (label) {
      this.buffer.push(label);
      if (this.buffer.length > this.bufferSize) this.buffer.shift();
    }
    return majorityGate(this.buffer, this.minCount);
  };

  HandGate.prototype.reset = function () {
    this.filter.reset();
    this.buffer = [];
  };

  return {
    alpha: alpha,
    oneEuro: oneEuro,
    createFilter: createFilter,
    confidenceGate: confidenceGate,
    majorityGate: majorityGate,
    extractFeatures: extractFeatures,
    HandGate: HandGate
  };
});
