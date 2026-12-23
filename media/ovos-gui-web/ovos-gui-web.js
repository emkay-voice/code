// src/screen.ts
var e = "ovos-gui-web.screen", t = /^([01][0-9]|2[0-3]):[0-5][0-9]$/, n = {
	speech: !0,
	savers: !0,
	sleep: !0,
	sleep_from: "22:00",
	sleep_to: "06:00"
};
function r(e, n) {
	let r = e ?? {}, i = {};
	typeof r.face == "string" && n.includes(r.face) && (i.face = r.face);
	for (let e of [
		"speech",
		"savers",
		"sleep"
	]) typeof r[e] == "boolean" && (i[e] = r[e]);
	for (let e of ["sleep_from", "sleep_to"]) typeof r[e] == "string" && t.test(r[e]) && (i[e] = r[e]);
	return i;
}
function i(e, t, n) {
	let r = (e) => {
		let [t, n] = String(e).split(":").map(Number);
		return (t || 0) * 60 + (n || 0);
	}, i = e.getHours() * 60 + e.getMinutes(), a = r(t), o = r(n);
	return a <= o ? i >= a && i < o : i >= a || i < o;
}
function a() {
	try {
		return JSON.parse(localStorage.getItem(e) || "{}") ?? {};
	} catch {
		return {};
	}
}
function o(t) {
	try {
		let { face: n, speech: r, savers: i, sleep: a, sleep_from: o, sleep_to: s } = t;
		localStorage.setItem(e, JSON.stringify({
			face: n,
			speech: r,
			savers: i,
			sleep: a,
			sleep_from: o,
			sleep_to: s
		}));
	} catch {}
}
var s = (e) => e.replace(/(\d+)$/, " $1").replace(/^./, (e) => e.toUpperCase()), c = {
	"ovos.listener.wakeword": "listenStart",
	"ovos.listener.record.started": "listenStart",
	"ovos.listener.record.ended": "listenEnd",
	"ovos.stt.failed": "failed",
	"ovos.utterance.handle": "thinkStart",
	"ovos.intent.handler.start": "thinkStart",
	"ovos.intent.handler.complete": "thinkEnd",
	"ovos.intent.handler.error": "failed",
	"ovos.intent.unmatched": "unmatched",
	"ovos.skills.fallback.ovos-skill-fallback-unknown.openvoiceos.start": "unmatched",
	"ovos.skills.fallback.skill-ovos-fallback-unknown.openvoiceos.start": "unmatched",
	"ovos.utterance.handled": "thinkEnd",
	"ovos.utterance.speak": "thinkEnd",
	"ovos.audio.output.started": "speakStart",
	"ovos.audio.output.ended": "speakEnd",
	"ovos.audio.output.visemes": "visemes",
	"ovos.listener.sleep": "sleep",
	"ovos.listener.awoken": "awoken",
	"ovos.face.expression": "expression",
	"ovos.stop": "stopped",
	"ovos.face.dark": "dark"
}, l = {
	"recognizer_loop:wakeword": "ovos.listener.wakeword",
	"recognizer_loop:record_begin": "ovos.listener.record.started",
	"recognizer_loop:record_end": "ovos.listener.record.ended",
	"recognizer_loop:speech.recognition.unknown": "ovos.stt.failed",
	"recognizer_loop:utterance": "ovos.utterance.handle",
	"mycroft.skill.handler.start": "ovos.intent.handler.start",
	"mycroft.skill.handler.complete": "ovos.intent.handler.complete",
	"mycroft.skill.handler.error": "ovos.intent.handler.error",
	complete_intent_failure: "ovos.intent.unmatched",
	speak: "ovos.utterance.speak",
	"recognizer_loop:audio_output_start": "ovos.audio.output.started",
	"recognizer_loop:audio_output_end": "ovos.audio.output.ended",
	"enclosure.mouth.viseme_list": "ovos.audio.output.visemes",
	"recognizer_loop:sleep": "ovos.listener.sleep",
	"mycroft.awoken": "ovos.listener.awoken",
	"visage.face.expression": "ovos.face.expression",
	"mycroft.stop": "ovos.stop",
	"mycroft.audio.speech.stop": "ovos.stop"
}, u = (e) => c[l[e] ?? e], d = (e) => l[e] ?? e, f = {
	0: {
		w: 46,
		up: 5,
		down: 30,
		round: .6,
		smile: 4
	},
	1: {
		w: 18,
		up: 20,
		down: 20,
		round: .5,
		smile: 0
	},
	2: {
		w: 22,
		up: 17,
		down: 17,
		round: .35,
		smile: 0
	},
	3: {
		w: 34,
		up: 4,
		down: 20,
		round: .7,
		smile: 3
	},
	4: {
		w: 56,
		up: 0,
		down: 0,
		round: 1,
		smile: 7
	},
	5: {
		w: 34,
		up: 11,
		down: 11,
		round: .4,
		smile: 2
	},
	6: {
		w: 16,
		up: 14,
		down: 14,
		round: .5,
		smile: 0
	},
	7: {
		w: 30,
		up: 26,
		down: 34,
		round: .55,
		smile: 0
	}
};
function p(e, t, n, r) {
	let i = Math.abs(t) / e.w, a = Math.max(0, 1 - i * i) ** +e.round;
	return 50 + r * n * a - e.smile * i * i;
}
function m(e) {
	let t = f[e] ?? f[4], n = Array.from({ length: 9 }, (e, n) => -t.w * Math.cos(Math.PI * n / 8)), r = n.map((e) => [100 + e, p(t, e, t.up, -1)]), i = n.slice(1, -1).reverse().map((e) => [100 + e, p(t, e, t.down, 1)]);
	return [...r, ...i];
}
var h = Object.fromEntries(Object.keys(f).map((e) => [e, m(+e)])), g = (e, t, n) => e.map(([e, r], i) => [e + (t[i][0] - e) * n, r + (t[i][1] - r) * n]);
function _(e, t) {
	let n = t.length, r = (e) => t[(e + n) % n];
	e.moveTo(t[0][0], t[0][1]);
	for (let t = 0; t < n; t++) {
		let n = r(t - 1), i = r(t), a = r(t + 1), o = r(t + 2);
		e.bezierCurveTo(i[0] + (a[0] - n[0]) / 6, i[1] + (a[1] - n[1]) / 6, a[0] - (o[0] - i[0]) / 6, a[1] - (o[1] - i[1]) / 6, a[0], a[1]);
	}
	e.closePath();
}
function v(e, t) {
	if (t < 0) return null;
	for (let n of e) if (Array.isArray(n) && t < Number(n[1])) {
		let e = parseInt(String(n[0]), 10);
		return e in f ? e : 4;
	}
	return null;
}
function y(e) {
	let t = (e) => "aeiæäéèy".includes(e) ? "0" : "ouøåöóü".includes(e) ? "2" : "bpm".includes(e) ? "4" : "fv".includes(e) ? "5" : "w".includes(e) ? "1" : "3", n = [], r = 0;
	for (let i of e.toLowerCase()) /\p{L}/u.test(i) ? (r += .07, n.push([t(i), +r.toFixed(3)])) : (i === " " || i === "," || i === ".") && (r += i === " " ? .03 : .2, n.push(["4", +r.toFixed(3)]));
	return n.push(["4", +(r + .1).toFixed(3)]), n;
}
// src/attention.ts
var b = 4e3, x = 4, S = 1e3, C = 2e4, w = 20, ee = class {
	face;
	onChange;
	shown = !1;
	timer;
	steps = [];
	said = [];
	constructor(e, t) {
		this.face = e, this.onChange = t;
	}
	get mode() {
		return this.face.mode;
	}
	handle(e, t) {
		let n = u(e), r = this.face.mode;
		switch ((n === "listenStart" || n === "thinkStart" || n === "stopped" || n === "expression") && this.stopSteps(), (n === "listenStart" || n === "stopped") && (this.said = []), n === "thinkEnd" && e.endsWith("speak") && typeof t.utterance == "string" && this.said.push(t.utterance), n) {
			case "expression":
				Array.isArray(t.steps) ? this.playSteps(t.steps) : typeof t.name == "string" && this.face.express(t.name, typeof t.seconds == "number" ? t.seconds : void 0);
				break;
			case "listenStart":
				this.show("listening"), this.face.widen();
				break;
			case "listenEnd":
				r === "listening" && this.show("thinking");
				break;
			case "thinkStart":
				r !== "speaking" && this.show("thinking");
				break;
			case "thinkEnd":
				r === "thinking" && this.settle(b);
				break;
			case "stopped":
				(r === "speaking" || r === "thinking") && this.settle(b);
				break;
			case "unmatched":
				r === "thinking" && this.settle(b), this.face.express("sad", x);
				break;
			case "failed":
				(r === "listening" || r === "thinking") && this.settle(b);
				break;
			case "speakStart": {
				this.show("speaking");
				let e = this.said.shift();
				e && this.face.playVisemes(y(e));
				break;
			}
			case "speakEnd":
				this.settle(S);
				break;
			case "visemes":
				this.shown && this.face.playVisemes(Array.isArray(t.visemes) ? t.visemes : null);
				break;
			case "dark":
				this.face.dark = t.dark !== !1, this.onChange();
				break;
			case "sleep":
			case "awoken": this.face.sleeping = n === "sleep", this.onChange();
		}
	}
	playSteps(e) {
		let t = 0;
		for (let n of e.slice(0, w)) {
			if (!n || typeof n != "object" || typeof n.name != "string") continue;
			let e = n.name, r = Math.max(.1, Math.min(30, Number(n.seconds) || 2));
			this.steps.push(setTimeout(() => this.face.express(e, r), t)), t += r * 1e3;
		}
		this.steps.push(setTimeout(() => this.face.express("rest"), t));
	}
	stopSteps() {
		for (let e of this.steps) clearTimeout(e);
		this.steps = [];
	}
	show(e) {
		this.face.setMode(e), this.shown = !0, clearTimeout(this.timer), (e === "listening" || e === "thinking") && (this.timer = setTimeout(() => this.hide(), C)), this.onChange();
	}
	settle(e) {
		this.face.setMode("rest"), clearTimeout(this.timer), this.timer = setTimeout(() => this.hide(), e), this.onChange();
	}
	hide() {
		this.shown = !1, this.face.setMode("rest"), this.onChange();
	}
}, T = 11.7, E = 21.9, D = 64.8, O = 135.2, k = 82, A = 100, j = 137.5, te = 11.7, M = "#ff4b4b";
function N(e, t) {
	if (t.length < 2 || t[1].x <= t[0].x) return !1;
	let n = (t[1].x - t[0].x) / 70.39999999999999;
	return e.translate(t[0].x - D * n, t[0].y - k * n), e.scale(n, n), !0;
}
function P(e, t, n, r = T) {
	e.save(), e.strokeStyle = n, e.lineWidth = r, e.lineCap = "round", e.lineJoin = "round", e.stroke(new Path2D(t)), e.restore();
}
function F(e, t, n) {
	e.fillStyle = n, e.fill(new Path2D(t));
}
function I(e, t, n, r, i = {}) {
	let a = i.r ?? E;
	e.save(), e.translate(n + (i.dx ?? 0), r + (i.dy ?? 0)), e.scale(i.s ?? 1, (i.s ?? 1) * (i.open ?? 1)), e.lineWidth = T, e.lineCap = "round", e.strokeStyle = t.eyeDim, e.beginPath(), e.arc(0, 0, a, 0, Math.PI * 2), e.stroke(), e.rotate((i.rot ?? 0) * Math.PI / 180), e.strokeStyle = i.arc ?? t.eye, e.beginPath(), e.arc(0, 0, a, Math.PI, Math.PI * 2), e.stroke(), e.restore();
}
var L = (e, t, n = {}) => {
	I(e, t, D, k, n), I(e, t, O, k, n);
}, ne = (e, t, n, r) => P(e, `M${n - 22} ${r + 8}Q${n} ${r - 26} ${n + 22} ${r + 8}`, t.eye), re = (e, t, n, r, i) => P(e, i ? `M${n - 14} ${r - 15}L${n + 12} ${r}L${n - 14} ${r + 15}` : `M${n + 14} ${r - 15}L${n - 12} ${r}L${n + 14} ${r + 15}`, t.eye);
function R(e, t, n, r) {
	let i = "";
	for (let e = 0; e < 60; e++) {
		let t = e / 59 * 1.9 * 2 * Math.PI, a = 2 + 22 * e / 59;
		i += `${e ? "L" : "M"}${n + a * Math.cos(t)} ${r + a * Math.sin(t)}`;
	}
	P(e, i, t.eye, 8);
}
function ie(e, t, n, r, i) {
	I(e, t, n, r, { r: i }), F(e, `M${n + 3.6} ${r}A3.6 3.6 0 1 0 ${n - 3.6} ${r}A3.6 3.6 0 1 0 ${n + 3.6} ${r}Z`, t.eye);
}
function ae(e, t, n, r) {
	I(e, t, n, r, { arc: M }), P(e, `M${n} ${r - 9}L${n} ${r + 9}`, M, 6);
}
var oe = (e, t, n = 54.7, r = 39, i = j, a = A) => P(e, `M${a - n / 2} ${i}Q${a} ${i + r} ${a + n / 2} ${i}`, t.mouth, te), se = (e, t, n = 30, r = 0, i = 141.5, a = A) => P(e, `M${a - n / 2} ${i + r}L${a + n / 2} ${i - r}`, t.mouth, te), ce = (e, t, n = 46, r = 36, i = 133.5) => P(e, `M${A - n / 2} ${i}Q${A} ${i + r} ${A + n / 2} ${i}Z`, t.mouth, 10.7), le = (e, t, n, r, i) => P(e, `M${A + n} ${i}A${n} ${r} 0 1 0 ${A - n} ${i}A${n} ${r} 0 1 0 ${A + n} ${i}Z`, t.mouth, 10.7);
function ue(e, t, n = 40, r = 143.5, i = 4) {
	let a = n / 4, o = `M${A - n / 2} ${r}`;
	for (let e = 0; e < 4; e++) {
		let t = A - n / 2 + e * a;
		o += `Q${t + a / 2} ${r + (e % 2 ? i : -i)} ${t + a} ${r}`;
	}
	P(e, o, t.mouth, 9.7);
}
function de(e, t, n = 40, r = 143.5) {
	let i = "";
	for (let e = 0; e < 6; e++) i += `${e ? "L" : "M"}${A - n / 2 + e * n / 5} ${r + (e % 2 ? 5 : -5)}`;
	P(e, i, t.mouth, 9.7);
}
function fe(e, t, n, r, i, a, o) {
	let s = A - n / 2, c = A + n / 2, l = i + a, u = i - a;
	P(e, `M${s} ${l}L${c} ${u}Q${A} ${i + r * 2} ${s} ${l}Z`, t.mouth, 10.7);
	let d = (e) => l + (u - l) * (e - s) / n, f = (e) => r * (1 - ((e - A) / (n / 2)) ** 2);
	if (o) {
		let r = "";
		for (let e = 0; e <= 6; e++) {
			let t = s + 14 + e * (n - 28) / 6;
			r += `${e ? "L" : "M"}${t} ${d(t) + (e % 2 ? f(t) * .7 : 0)}`;
		}
		P(e, r, t.mouth, 7.699999999999999);
	} else for (let r = 1; r <= 3; r++) {
		let a = s + r * n / 4;
		P(e, `M${a} ${d(a)}L${a} ${i + f(a) - 4}`, t.mouth, 7.699999999999999);
	}
}
var pe = {
	surprised: {
		eyes: (e, t) => L(e, t, { s: 1.14 }),
		mouth: (e, t) => le(e, t, 8, 8, 145.5)
	},
	laughing: {
		eyes: (e, t) => (re(e, t, D, 84, !0), re(e, t, O, 84, !1)),
		mouth: (e, t) => ce(e, t, 52, 42, 131.5)
	},
	proud: {
		eyes: (e, t) => (ne(e, t, D, 88), ne(e, t, O, 88)),
		mouth: (e, t) => ce(e, t)
	},
	wink: {
		eyes: (e, t) => (I(e, t, D, k), ne(e, t, O, 88)),
		mouth: (e, t) => oe(e, t, 56, 44, 135.5)
	},
	singing: {
		eyes: (e, t) => (ne(e, t, D, 88), ne(e, t, O, 88)),
		mouth: (e, t) => le(e, t, 9, 9, 143.5),
		props: (e, t) => {
			P(e, "M150 150V118l16 6", t.accent, 5), e.save(), e.fillStyle = t.accent, e.beginPath(), e.ellipse(144, 150, 7, 5.5, 0, 0, Math.PI * 2), e.fill(), e.restore();
		}
	},
	loving: {
		eyes: (e, t) => L(e, t),
		mouth: (e, t) => oe(e, t, 56, 44, 135.5),
		props: (e, t) => F(e, "M160 134C146 124 150 114 160 121C170 114 174 124 160 134Z", t.accent)
	},
	almost: {
		eyes: (e, t) => L(e, t, {
			dx: 6,
			rot: 18
		}),
		mouth: (e, t) => ue(e, t, 32, 141.5, 3)
	},
	pondering: {
		eyes: (e, t) => L(e, t, {
			dx: -8,
			dy: -8,
			rot: -30
		}),
		mouth: (e, t) => se(e, t, 18, 0, 143.5, 112)
	},
	working: {
		eyes: (e, t) => L(e, t, {
			dy: 6,
			open: .6
		}),
		mouth: (e, t) => se(e, t, 26, 0, 139.5),
		props: (e, t) => {
			F(e, "M79 166H121A3 3 0 0 1 121 172H79A3 3 0 0 1 79 166Z", "#24303d"), F(e, "M79 166H103A3 3 0 0 1 103 172H79A3 3 0 0 1 79 166Z", t.accent);
		}
	},
	panting: {
		eyes: (e, t) => (I(e, t, D, 86, { open: .55 }), I(e, t, O, 86, { open: .55 })),
		mouth: (e, t) => le(e, t, 14, 10, 143.5),
		props: (e, t) => F(e, "M166 92Q175 106 173 110A7.5 7.5 0 0 1 159 110Q157 106 166 92Z", t.accent)
	},
	"eye-roll": {
		eyes: (e, t) => L(e, t, {
			dy: -12,
			rot: -35,
			open: .9
		}),
		mouth: (e, t) => se(e, t, 28, 3, 141.5)
	},
	"cross-eyed": {
		eyes: (e, t) => (I(e, t, 70.8, k, { rot: 40 }), I(e, t, 129.2, k, { rot: -40 })),
		mouth: (e, t) => ue(e, t)
	},
	dizzy: {
		eyes: (e, t) => (R(e, t, D, k), R(e, t, O, k)),
		mouth: (e, t) => ue(e, t, 40, 145.5, 5)
	},
	confused: {
		eyes: (e, t) => (I(e, t, D, k, { s: .86 }), I(e, t, O, 79, { s: 1.12 })),
		mouth: (e, t) => de(e, t)
	},
	crazy: {
		eyes: (e, t) => (ie(e, t, 66.8, 88, 15), ie(e, t, 133.2, 78, 25)),
		mouth: (e, t) => fe(e, t, 96, 30, 135.5, 5, !1)
	},
	evil: {
		eyes: (e, t) => (ae(e, t, D, 78), ae(e, t, O, 78)),
		mouth: (e, t) => fe(e, t, 96, 30, 135.5, 0, !0)
	}
}, me = "ovos-face/1", he = "ovos-face-asset", ge = {
	eye: "#F5F5F5",
	eyeDim: "#6D6D6D",
	mouth: "#FFFFFF",
	accent: "#1E9BFF",
	led: "#70656A",
	matrix: "#E1F3FF",
	matrixGlow: "#ADDEFB"
}, _e = /* @__PURE__ */ new Map(), ve = /* @__PURE__ */ new Map(), ye = /* @__PURE__ */ new Map(), z = {
	eyes: (e, t) => void _e.set(e, t),
	mouth: (e, t) => void ve.set(e, t),
	backdrop: (e, t) => void ye.set(e, t),
	visemes: {
		CX: 100,
		CY: 50,
		tracePath: _
	}
}, be = () => ({
	eyes: [..._e.keys()],
	mouth: [...ve.keys()]
}), B = (e) => typeof e == "string" ? { style: e } : e, V = class extends Error {}, xe = (e) => typeof e == "number" && Number.isFinite(e);
function Se(e, t) {
	let n = e;
	if (!n || !Array.isArray(n.eyes) || n.eyes.length < 1 || !n.mouth) throw new V(`${t} needs eyes and a mouth`);
	for (let e of n.eyes) if (!xe(e?.x) || !xe(e?.y) || !xe(e?.r)) throw new V(`${t}: an eye needs x, y and r`);
	if (!xe(n.mouth.x) || !xe(n.mouth.y) || !xe(n.mouth.w)) throw new V(`${t}: the mouth needs x, y and w`);
	return n;
}
function Ce(e, t = "") {
	if (e?.format !== "ovos-face/1") throw new V(`format must be ${me}`);
	if (typeof e.name != "string" || !/^[a-z0-9][a-z0-9_-]*$/.test(e.name)) throw new V("name must be lower case letters, digits, - or _");
	let n = B(e.eyes), r = B(e.mouth), i = _e.get(n.style), a = ve.get(r.style);
	if (!i) throw new V(`no eye style ${n.style}`);
	if (!a) throw new V(`no mouth style ${r.style}`);
	let o;
	if (e.backdrop) {
		let t = ye.get(e.backdrop.style);
		if (!t) throw new V(`no backdrop ${e.backdrop.style}`);
		o = {
			style: t,
			options: e.backdrop
		};
	}
	let s = Se(e.layout?.full, "layout.full"), c = e.layout.compact ? Se(e.layout.compact, "layout.compact") : s, l = e.badge ?? {
		shape: "circle",
		radius: 363
	};
	if (l.shape !== "circle" && l.shape !== "rounded") throw new V("badge.shape must be circle or rounded");
	return {
		manifest: e,
		eyes: {
			style: i,
			options: n
		},
		mouth: {
			style: a,
			options: r
		},
		backdrop: o,
		layout: {
			full: s,
			compact: c
		},
		box: e.box ?? {
			x: 0,
			y: 75,
			w: 480,
			h: 470
		},
		badge: {
			shape: l.shape,
			centre: l.centre ?? [240, 310],
			radius: l.radius,
			corner: l.shape === "rounded" ? l.corner ?? 0 : l.radius
		},
		palette: {
			...ge,
			...e.palette
		},
		baseUrl: t
	};
}
function H(e) {
	let t = new Path2D(), { centre: n, radius: r, corner: i } = e.badge;
	return t.roundRect(n[0] - r, n[1] - r, 2 * r, 2 * r, i), t;
}
function we(e, t, n) {
	let r = n.compact ? t.layout.compact : t.layout.full;
	t.backdrop && !n.compact && t.backdrop.style.paint(e, n, t.backdrop.options, t.baseUrl), t.eyes.style.paint(e, r.eyes, n, t.eyes.options), n.asleep ? Te(e, r.mouth, n) : t.mouth.style.paint(e, r.mouth, n, t.mouth.options);
}
function Te(e, t, n) {
	let r = t.w * .16;
	e.save(), e.fillStyle = n.palette.mouth, e.textAlign = "center", e.textBaseline = "middle";
	for (let i = 0; i < 3; i++) {
		let a = (n.elapsed / 3.6 + i / 3) % 1, o = r * (.7 + .5 * a);
		e.globalAlpha = Math.sin(Math.PI * a), e.font = `700 ${o}px system-ui, sans-serif`, e.fillText("Z", t.x - t.w * .12 + t.w * .32 * a, t.y + r * .4 - r * 2.2 * a);
	}
	e.restore();
}
var Ee = (e, t) => !!(e.eyes.style.moves?.(t) || e.mouth.style.moves?.(t));
z.eyes("lens", {
	paint(e, t, n, r) {
		let i = r.expressive === !0, a = i && n.sheet ? pe[n.sheet] : void 0;
		if (a) {
			if (e.save(), N(e, t)) {
				a.eyes(e, n.palette), De(n) && (a.mouth?.(e, n.palette), a.props?.(e, n.palette)), e.restore();
				return;
			}
			e.restore();
		}
		for (let r of t) {
			let t = r.r * (57 / 71), a = r.r * (28 / 71);
			if (e.save(), e.lineWidth = a, e.lineCap = "round", !i) e.translate(r.x, r.y), e.scale(n.eyeScale, n.eyeScale * n.eyeOpen), U(e, t, n, Math.PI, Math.PI), e.restore();
			else {
				if (e.translate(r.x + n.look[0] * r.r, r.y + n.look[1] * r.r), e.scale(n.eyeScale, n.eyeScale), n.happy < 1) {
					e.globalAlpha = 1 - n.happy;
					let r = -t - a + n.lid * (t * 1.3 + a);
					if (n.lid > .02 && (e.save(), e.beginPath(), e.rect(-t - a, r, 2 * (t + a), 2 * (t + a)), e.clip()), n.lid > .15 ? U(e, t, n, 0, 0) : n.glint === null ? U(e, t, n, Math.PI, Math.PI) : U(e, t, n, n.glint, Math.PI / 2), n.lid > .02) {
						e.restore();
						let i = t + a / 2, o = Math.sqrt(Math.max(0, i * i - r * r)) - a / 2;
						o > 0 && (e.strokeStyle = n.palette.eye, e.beginPath(), e.moveTo(-o, r), e.lineTo(o, r), e.stroke());
					}
				}
				n.happy > 0 && (e.globalAlpha = n.happy, e.strokeStyle = n.palette.eye, e.beginPath(), e.arc(0, t * .35, t, Math.PI * 1.08, Math.PI * 1.92), e.stroke()), e.restore();
			}
		}
	},
	moves: () => !1
});
var De = (e) => !!(e.sheet && pe[e.sheet]?.mouth && e.mode !== "speaking" && e.mode !== "listening");
function U(e, t, n, r, i) {
	e.strokeStyle = n.palette.eyeDim, e.beginPath(), e.arc(0, 0, t, 0, Math.PI * 2), e.stroke(), i && (e.strokeStyle = n.palette.eye, e.beginPath(), e.arc(0, 0, t, r, r + i), e.stroke());
}
function Oe(e, t, n) {
	e.fillStyle = n;
	for (let n = 0; n < 7; n++) {
		let r = n % 3 == 0 ? .6 : n % 2 == 0 ? .3 : 0, i = 24 * (1 + .6 * -Math.cos((t + r) / .9 * 2 * Math.PI));
		e.beginPath(), e.roundRect(64 + n * 12 - 3, 50 - i / 2, 6, i, 3), e.fill();
	}
}
z.mouth("outline", {
	paint(e, t, n, r) {
		let i = t.w / 200;
		if (e.save(), e.translate(t.x - 100 * i, t.y - 50 * i), e.scale(i, i), !De(n)) {
			if (n.mode === "listening") Oe(e, n.elapsed, n.palette.accent);
			else {
				let t = Number(r.lift ?? 0) + (n.mode === "speaking" ? 0 : 12 * n.happy), i = n.mode === "speaking" ? 0 : n.frown ?? 0, a = t * (1 - Math.min(1, i * 2)) - 26 * Math.max(0, i * 2 - 1), o = a ? n.lips.map(([e, t]) => [e, t - a * ((e - 100) / 56) ** 2]) : n.lips;
				e.lineWidth = Number(r.stroke ?? 24 / (178 / 112)), e.lineCap = "round", e.lineJoin = "round", e.strokeStyle = n.palette.mouth, e.beginPath(), _(e, o), e.stroke();
			}
		}
		e.restore();
	},
	moves: (e) => e === "listening"
});
var ke = /* @__PURE__ */ new Map();
z.backdrop("image", { paint(e, t, n, r) {
	let i = new URL(String(n.image), r || location.href).href, a = ke.get(i);
	a || (a = new Image(), a.onload = () => document.dispatchEvent(new Event(he)), a.src = i, ke.set(i, a)), a.complete && a.naturalWidth && e.drawImage(a, Number(n.x ?? 0), Number(n.y ?? 0), Number(n.w ?? 480), Number(n.h ?? 800));
} });
// src/face/face.ts
var W = 45, Ae = 120, je = 75, Me = 160, Ne = 6e3, Pe = 240, Fe = 600, Ie = .08, Le = .62, Re = 1.18, ze = 1e3, Be = 1800, Ve = 2500, He = 1.4, Ue = [-.22, -.32], We = .85, Ge = 2500, Ke = 3e4, qe = 3e3, Je = {
	"look-left": { look: [-.4, 0] },
	"look-right": { look: [.4, 0] },
	"look-up": { look: [0, -.4] },
	"look-down": { look: [0, .35] },
	thinking: { look: Ue },
	sad: {
		look: [0, .3],
		lid: .45,
		frown: 1
	},
	shy: {
		look: [.25, .35],
		lid: .3
	},
	skeptical: {
		look: [.35, -.1],
		lid: .4,
		frown: .5
	},
	yawning: {
		lid: .7,
		mouth: 7,
		look: [0, -.12],
		ease: 420
	},
	tired: {
		lid: .42,
		look: [0, .12],
		ease: 900
	},
	"glance-left": {
		look: [-.26, .03],
		ease: 300
	},
	"glance-right": {
		look: [.26, .03],
		ease: 300
	},
	"glance-up": {
		look: [.08, -.24],
		ease: 340
	},
	"glance-down": {
		look: [-.05, .22],
		ease: 340
	}
}, Ye = 15e3, Xe = [6e3, 15e3], Ze = 9e4, Qe = 3e5;
function $e(e, t) {
	if (e < Ye) return null;
	let n = e >= Qe ? 2 : +(e >= Ze), r = [
		["glance-left", .22],
		["glance-right", .22],
		["glance-up", .12],
		["glance-down", .12],
		["double-blink", .16],
		["yawning", [
			0,
			.1,
			.16
		][n]],
		["tired", [
			0,
			.04,
			.2
		][n]]
	], i = t * r.reduce((e, [, t]) => e + t, 0);
	for (let [e, t] of r) if ((i -= t) < 0) return e;
	return "glance-left";
}
var et = {
	"glance-left": [1200, 2600],
	"glance-right": [1200, 2600],
	"glance-up": [1e3, 2e3],
	"glance-down": [1200, 2400],
	"double-blink": [0, 0],
	yawning: [2200, 2800],
	tired: [5e3, 9e3]
}, tt = {
	neutral: "rest",
	proud: "happy",
	laughing: "happy",
	singing: "happy",
	loving: "happy",
	almost: "thinking",
	pondering: "thinking",
	working: "waiting",
	panting: "working",
	dizzy: "cross-eyed",
	"cross-eyed": "surprised",
	crazy: "dizzy",
	"eye-roll": "look-up",
	wink: "blink",
	confused: "skeptical",
	evil: "skeptical"
}, nt = "rgba(20, 27, 36, 0.92)", rt = (e, t) => 1 - Math.exp(-e / t), it = class {
	now;
	mode = "rest";
	sleeping = !1;
	get drowsy() {
		return this.sleeping || this.now() < this.sleepyUntil;
	}
	dark = !1;
	restSince;
	blinkUntil = 0;
	wideUntil = 0;
	happyUntil = 0;
	sleepyUntil = 0;
	waitingUntil = 0;
	thinkingSince = 0;
	pose = null;
	poseUntil = 0;
	sheet = null;
	sheetUntil = 0;
	visemes = null;
	anchor = 0;
	changed = () => {};
	constructor(e = () => performance.now()) {
		this.now = e, this.restSince = this.now();
	}
	setMode(e) {
		e !== this.mode && (this.restSince = this.now()), e === "thinking" && this.mode !== "thinking" && (this.thinkingSince = this.now()), this.mode = e, e !== "speaking" && (this.visemes = null), this.changed();
	}
	playVisemes(e) {
		this.visemes = e, this.anchor = this.now(), this.changed();
	}
	blink(e = Pe) {
		this.blinkUntil = this.now() + e, this.changed();
	}
	widen(e = Fe) {
		this.wideUntil = this.now() + e, this.changed();
	}
	express(e, t) {
		let n = e, r = this.now(), i = typeof t == "number" && t > 0 ? Math.min(t * 1e3, Ke) : 0;
		e !== "blink" && (this.sheet = null), e in pe && (this.sheet = e, this.sheetUntil = r + (i || qe));
		for (let t = 0; t < 5 && !this.draws(e); t++) {
			if (!(e in tt)) return this.sheet ? n : !1;
			e = tt[e];
		}
		let a = this.now(), o = typeof t == "number" && t > 0 ? Math.min(t * 1e3, Ke) : 0;
		return e === "rest" ? (this.pose = null, this.happyUntil = this.wideUntil = this.sleepyUntil = this.waitingUntil = 0, this.sleeping = !1) : e === "blink" ? this.blink() : e === "surprised" ? this.widen(o || ze) : e === "waiting" ? o ? this.waitingUntil = a + o : (this.mode = "thinking", this.thinkingSince = a - Ve) : e === "sleepy" ? o ? this.sleepyUntil = a + o : this.sleeping = !0 : e === "happy" ? this.happyUntil = a + (o || Be) : (this.pose = Je[e], this.poseUntil = a + (o || Ge)), this.changed(), this.sheet ? n : e;
	}
	idle(e = Math.random(), t = Math.random()) {
		let n = this.now();
		if (this.mode !== "rest" || this.drowsy || this.dark || this.endsAt() !== 1e400) return null;
		let r = $e(n - this.restSince, e);
		if (!r) return null;
		if (r === "double-blink") this.blink();
		else {
			let [e, i] = et[r];
			this.pose = Je[r], this.poseUntil = n + e + t * (i - e);
		}
		return this.changed(), r;
	}
	get lookEase() {
		return this.posed?.ease ?? Ae;
	}
	get sheetFace() {
		return this.sheet && this.now() < this.sheetUntil ? this.sheet : null;
	}
	draws(e) {
		return e in Je || [
			"rest",
			"blink",
			"surprised",
			"waiting",
			"sleepy",
			"happy"
		].includes(e);
	}
	endsAt() {
		let e = this.now(), t = [
			this.happyUntil,
			this.wideUntil,
			this.poseUntil,
			this.blinkUntil,
			this.sheetUntil,
			this.sleepyUntil,
			this.waitingUntil
		].filter((t) => t > e);
		return t.length ? Math.min(...t) : 1e400;
	}
	get posed() {
		return this.pose && this.now() < this.poseUntil ? this.pose : null;
	}
	targetCode() {
		return this.mode === "speaking" ? this.visemes ? v(this.visemes, (this.now() - this.anchor) / 1e3) ?? 4 : 4 : this.posed?.mouth ?? 4;
	}
	get asleep() {
		return (this.dark || this.drowsy) && this.mode === "rest" && !this.posed && !this.sheetFace && this.now() >= this.happyUntil;
	}
	get targetEyeOpen() {
		return this.now() < this.blinkUntil || this.drowsy || this.asleep ? Ie : this.mode === "thinking" ? Le : 1;
	}
	get targetLid() {
		return this.now() < this.blinkUntil || this.asleep ? 1 : Math.max(this.drowsy ? We : 0, this.posed?.lid ?? 0);
	}
	get waiting() {
		return this.mode === "thinking" && this.now() - this.thinkingSince >= Ve || this.now() < this.waitingUntil;
	}
	get targetLook() {
		let e = this.posed?.look;
		return e && this.mode !== "speaking" ? e : this.mode === "thinking" && !this.waiting ? Ue : [0, 0];
	}
	get targetFrown() {
		return this.mode === "speaking" ? 0 : this.posed?.frown ?? 0;
	}
	get targetHappy() {
		return +(this.now() < this.happyUntil);
	}
	get targetEyeScale() {
		return this.now() < this.wideUntil ? Re : 1;
	}
}, at = class {
	canvas;
	controller;
	face;
	lips = h[4];
	eyeOpen = 1;
	eyeScale = 1;
	lid = 0;
	look = [0, 0];
	happy = 0;
	frown = 0;
	last = 0;
	start = performance.now();
	nextBlink = 0;
	nextIdle = 0;
	raf = 0;
	idleLife = !0;
	compact = !1;
	ctx;
	motion = matchMedia("(prefers-reduced-motion: reduce)");
	constructor(e, t, n) {
		this.canvas = e, this.controller = t, this.face = n, this.ctx = e.getContext("2d"), t.changed = () => this.sync(), this.scheduleBlink(performance.now()), this.scheduleIdle(performance.now()), new ResizeObserver(() => this.resize()).observe(e), document.addEventListener("visibilitychange", () => this.sync()), document.addEventListener(he, () => this.draw()), this.motion.addEventListener("change", () => this.sync()), this.resize();
	}
	forceStill = !1;
	get still() {
		return this.forceStill || this.motion.matches;
	}
	sync() {
		let e = !document.hidden && (!this.still || this.controller.mode === "speaking");
		e && !this.raf ? (clearTimeout(this.wake), this.last = performance.now(), this.raf = requestAnimationFrame((e) => this.tick(e))) : !e && this.raf ? (cancelAnimationFrame(this.raf), this.raf = 0, this.draw()) : e || this.draw();
	}
	scheduleBlink(e) {
		this.nextBlink = e + Ne + Math.random() * 6e3;
	}
	scheduleIdle(e) {
		this.nextIdle = e + Xe[0] + Math.random() * (Xe[1] - Xe[0]);
	}
	tick(e) {
		this.raf = 0;
		let t = e - this.last;
		this.last = e;
		let n = this.controller;
		if (!this.still) {
			e >= this.nextBlink && (n.blink(), this.scheduleBlink(e)), e >= this.nextIdle && (this.idleLife && n.idle() === "double-blink" && (this.nextBlink = e + Pe + 160), this.scheduleIdle(e)), this.lips = g(this.lips, h[n.targetCode()], rt(t, W)), this.eyeOpen += (n.targetEyeOpen - this.eyeOpen) * rt(t, Ae), this.eyeScale += (n.targetEyeScale - this.eyeScale) * rt(t, Ae);
			let r = rt(t, n.lookEase);
			this.lid += (n.targetLid - this.lid) * rt(t, je);
			let [i, a] = n.targetLook;
			this.look = [this.look[0] + (i - this.look[0]) * r, this.look[1] + (a - this.look[1]) * r], this.happy += (n.targetHappy - this.happy) * rt(t, Me), this.frown += (n.targetFrown - this.frown) * rt(t, Me);
		}
		this.draw(), this.settled() ? this.sleepUntilBlink(e) : this.sync();
	}
	wake;
	lastSheet = null;
	sheetFor() {
		return this.face.eyes.options.expressive === !0 ? this.controller.sheetFace : null;
	}
	settled() {
		let e = this.controller;
		if (e.mode === "speaking" || Ee(this.face, e.mode) || e.mode === "thinking") return !1;
		let [t, n] = e.targetLook, r = h[e.targetCode()], i = (e, t) => Math.abs(e - t) < .002;
		return this.sheetFor() === this.lastSheet && i(this.eyeOpen, e.targetEyeOpen) && i(this.eyeScale, e.targetEyeScale) && i(this.lid, e.targetLid) && i(this.happy, e.targetHappy) && i(this.frown, e.targetFrown) && i(this.look[0], t) && i(this.look[1], n) && this.lips.every(([e, t], n) => Math.abs(e - r[n][0]) < .05 && Math.abs(t - r[n][1]) < .05);
	}
	sleepUntilBlink(e) {
		clearTimeout(this.wake);
		let t = this.controller.asleep ? e + 80 : Math.min(this.nextBlink, this.idleLife ? this.nextIdle : 1e400, this.controller.endsAt());
		this.wake = setTimeout(() => this.sync(), Math.max(16, t - e));
	}
	frame() {
		let e = this.controller, t = e.targetCode(), n = t === 7 ? 0 : t, r = {
			mode: e.mode,
			viseme: n,
			compact: this.compact,
			palette: this.face.palette
		};
		this.lastSheet = this.sheetFor();
		let i = (performance.now() - this.start) / 1e3;
		if (this.still) return {
			...r,
			eyeOpen: e.targetEyeOpen,
			eyeScale: 1,
			lips: h[t],
			elapsed: 0,
			lid: e.asleep ? 1 : e.drowsy ? We : 0,
			look: e.targetLook,
			glint: null,
			happy: e.targetHappy,
			frown: e.targetFrown,
			sheet: this.sheetFor(),
			asleep: e.asleep
		};
		let a = e.waiting ? -Math.PI / 2 + i / He % 1 * Math.PI * 2 : null;
		return {
			...r,
			eyeOpen: this.eyeOpen,
			eyeScale: this.eyeScale,
			lips: this.lips,
			elapsed: i,
			lid: this.lid,
			look: this.look,
			glint: a,
			happy: this.happy,
			frown: this.frown,
			sheet: this.sheetFor(),
			asleep: e.asleep && this.lid > .9
		};
	}
	resize() {
		let e = devicePixelRatio || 1, t = this.canvas.clientWidth, n = this.canvas.clientHeight;
		this.canvas.width = Math.max(1, Math.round(t * e)), this.canvas.height = Math.max(1, Math.round(n * e)), this.draw();
	}
	draw() {
		let { ctx: e, canvas: t } = this;
		if (e.setTransform(1, 0, 0, 1, 0, 0), e.clearRect(0, 0, t.width, t.height), this.compact) {
			let { centre: n, radius: r } = this.face.badge, i = Math.min(t.width, t.height) / (2 * r);
			e.setTransform(i, 0, 0, i, t.width / 2 - n[0] * i, t.height / 2 - n[1] * i), e.fillStyle = nt, e.fill(H(this.face));
		} else {
			let n = this.face.box, r = Math.min(t.width / n.w, t.height / n.h);
			e.setTransform(r, 0, 0, r, t.width / 2 - (n.x + n.w / 2) * r, t.height / 2 - (n.y + n.h / 2) * r);
		}
		we(e, this.face, this.frame());
	}
}, ot = {
	visage: { manifest: {
		format: "ovos-face/1",
		name: "visage",
		title: "Visage",
		author: "Oscillate Labs (ovos-gui-visage)",
		license: "Apache-2.0",
		eyes: "lens",
		mouth: "outline",
		layout: { full: {
			eyes: [{
				x: 110,
				y: 190,
				r: 71
			}, {
				x: 370,
				y: 190,
				r: 71
			}],
			mouth: {
				x: 240,
				y: 480,
				w: 318
			}
		} },
		box: {
			x: 0,
			y: 75,
			w: 480,
			h: 470
		},
		badge: {
			shape: "circle",
			centre: [240, 310],
			radius: 363
		}
	} },
	emkay: { manifest: {
		format: "ovos-face/1",
		name: "emkay",
		title: "Emkay",
		author: "Andreas Lorensen (emkay.ai)",
		license: "Apache-2.0",
		eyes: {
			style: "lens",
			expressive: !0
		},
		mouth: {
			style: "outline",
			stroke: 21,
			lift: 13
		},
		layout: { full: {
			eyes: [{
				x: 127.5,
				y: 252.5,
				r: 87.193
			}, {
				x: 352.5,
				y: 252.5,
				r: 87.193
			}],
			mouth: {
				x: 240,
				y: 461.25,
				w: 312.5
			}
		} },
		box: {
			x: 0,
			y: 130,
			w: 480,
			h: 470
		},
		badge: {
			shape: "rounded",
			centre: [240, 310],
			radius: 320,
			corner: 120
		}
	} },
	mark1: { load: () => import("./mark1-DXF_fFfh.js") },
	...Object.fromEntries([
		"scanner",
		"robot",
		"retro",
		"hybrid",
		"camera",
		"pod",
		"led",
		"orbit",
		"buddy"
	].map((e) => [e, { load: () => import("./visage-styles-DGs9OTHi.js").then((t) => ({ default: t.PRESETS[e] })) }]))
}, st = Object.keys(ot);
function ct(e) {
	let t = ot[e];
	return t && "manifest" in t ? Ce(t.manifest) : null;
}
var lt = /* @__PURE__ */ new Set();
function ut(e, t) {
	let n = e.default;
	if (!n || typeof n.register != "function" || !n.manifest) throw new V(`${t} is not a face pack`);
	return lt.has(t) || (n.register(z), lt.add(t)), Ce(n.manifest, t);
}
async function dt(e, t = {}) {
	let n = ot[e];
	if (n) return "manifest" in n ? Ce(n.manifest) : ut(await n.load(), `bundled:${e}`);
	let r;
	try {
		r = new URL(e, t.base ?? location.href);
	} catch {
		throw new V(`no face called ${e}`);
	}
	if (!/^https?:$/.test(r.protocol)) throw new V("a face pack must come over http(s)");
	if (/\.json$/.test(r.pathname)) {
		let e = await fetch(r);
		if (!e.ok) throw new V(`${r} answered ${e.status}`);
		return Ce(await e.json(), r.href);
	}
	if (/\.m?js$/.test(r.pathname)) {
		if (![location.origin, ...t.trustedOrigins ?? []].includes(r.origin)) throw new V(`code packs from ${r.origin} are not trusted here`);
		return ut(await import(
			/* @vite-ignore */
			r.href
), r.href);
	}
	throw new V(`no face called ${e}`);
}
// src/skills.ts
var G = (e) => e == null ? "" : String(e), K = (e) => e == null || e === "" || e === "None", ft = "–";
function pt(e) {
	if (K(e)) return null;
	if (typeof e == "number") return Number.isFinite(e) ? e : null;
	let t = String(e).trim(), n = Number(/^-?\d+,\d+$/.test(t) ? t.replace(",", ".") : t);
	return Number.isFinite(n) ? n : null;
}
var mt = (e) => pt(e) === null ? ft : `${Math.round(pt(e))}°`, ht = (e) => pt(e) === null ? ft : `${Math.round(pt(e))}%`, gt = [
	"☀️",
	"🌙",
	"🌤️",
	"🌤️",
	"☁️",
	"☁️",
	"⛅",
	"⛅",
	"🌦️",
	"🌦️",
	"🌧️",
	"🌧️",
	"⛈️",
	"⛈️",
	"🌨️",
	"❄️",
	"🌫️",
	"🌫️"
], _t = (e) => {
	let t = pt(e);
	return t !== null && t >= 0 && t < gt.length ? gt[Math.trunc(t)] : "☁️";
}, vt = (e) => Y("span", {
	class: "icon",
	"aria-hidden": "true"
}, _t(e)), yt = (e, t) => Y("li", {}, Y("strong", {}, e), Y("span", {}, t)), bt = (e) => !K(e.weatherLocation) && Y("p", { class: "muted" }, G(e.weatherLocation));
function xt(e) {
	let t = G(e.time_string).trim(), n = G(e.ampm_string).trim(), r = !n && /^(.*?)\s*([AaPp][Mm])$/.exec(t);
	return r ? {
		time: r[1],
		ampm: r[2].toUpperCase()
	} : {
		time: t,
		ampm: n
	};
}
function St(e) {
	return (t) => {
		let n = e ? [
			yt(mt(t.lowTemperature), "low"),
			yt(ht(t.chanceOfPrecipitation), "rain"),
			yt(ht(t.humidity), "humidity")
		] : [
			yt(mt(t.highTemperature), "high"),
			yt(mt(t.lowTemperature), "low"),
			yt(ht(t.chanceOfPrecipitation), "rain")
		], r = pt(t.windSpeed);
		return Q("weather skill", Y("h1", {}, G(e ? t.weatherDate : t.currentTimezone)), bt(t), Y("div", { class: "now" }, vt(t.weatherCode), Y("span", { class: "big" }, mt(e ? t.highTemperature : t.currentTemperature))), Y("ul", { class: "chips" }, ...n), r !== null && Y("p", { class: "muted" }, [!e && !K(t.humidity) ? `humidity ${ht(t.humidity)}` : "", `wind ${Math.round(r)}`].filter(Boolean).join(" · ")));
	};
}
function Ct(e) {
	return (t) => {
		let n = e ? t.hourlyForecast : t.forecast, r = n && typeof n == "object" ? n[e ? "hours" : "all"] : void 0, i = (Array.isArray(r) ? r : []).filter((e) => !!e && typeof e == "object");
		return Q("weather skill", e && !K(t.currentTimezone) && Y("h1", {}, G(t.currentTimezone)), bt(t), Y("ul", { class: "forecast" }, ...i.map((t) => Y("li", {}, Y("span", { class: "label" }, G(e ? t.time : t.date)), vt(t.weatherCondition), Y("strong", {}, mt(e ? t.temperature : t.highTemperature)), Y("span", { class: "muted" }, e ? ht(t.precipitation) : mt(t.lowTemperature))))));
	};
}
function wt(e) {
	let t = /^(?:(\d+)\s+days?,\s*)?(\d+(?::\d+){0,2})$/.exec(G(e).trim());
	if (!t) return null;
	let n = [
		0,
		0,
		0,
		...t[2].split(":").map(Number)
	].slice(-3);
	return Number(t[1] ?? 0) * 86400 + n[0] * 3600 + n[1] * 60 + n[2];
}
function Tt(e) {
	return e.addEventListener("error", () => e.replaceWith(Y("div", { class: "cover" }, "♪")), { once: !0 }), e;
}
function Et(e) {
	let t = Math.max(0, Math.round(e / 1e3)), n = [
		Math.floor(t / 3600),
		Math.floor(t % 3600 / 60),
		t % 60
	];
	return n[0] ? `${n[0]}:${String(n[1]).padStart(2, "0")}:${String(n[2]).padStart(2, "0")}` : `${n[1]}:${String(n[2]).padStart(2, "0")}`;
}
var Dt = (e) => {
	let t = (t) => {
		let n = e.closest(".page");
		n && (n.dataset.hold = t ? "1" : "");
	};
	e.addEventListener("pointerdown", () => t(!0)), e.addEventListener("pointerup", () => t(!1)), e.addEventListener("pointercancel", () => t(!1)), e.addEventListener("change", () => t(!1));
}, Ot = {
	shuffle: "<path d=\"M3 7h3.5c2 0 3 1 4.2 3l2.6 4c1.2 2 2.2 3 4.2 3H21M3 17h3.5c2 0 3-1 4-2.5M13.5 9.5c1-1.5 2-2.5 4-2.5H21M18 4l3 3-3 3M18 14l3 3-3 3\"/>",
	repeat: "<path d=\"M4 11V9a2 2 0 0 1 2-2h13M16 4l3 3-3 3M20 13v2a2 2 0 0 1-2 2H5M8 20l-3-3 3-3\"/>",
	quiet: "<path d=\"M4 9h4l5-4v14l-5-4H4z\"/>",
	loud: "<path d=\"M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11\"/>"
}, kt = (e, t = "") => {
	let n = Y("span", {
		class: "icon",
		"aria-hidden": "true"
	});
	return n.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${Ot[e]}</svg>${t ? `<b>${t}</b>` : ""}`, n;
}, At = (e, t) => {
	let n = {
		send: t.send,
		fault: () => {}
	}, r = Z(e.image, n), i = G(e.status).toLowerCase() === "playing", a = Number(e.length ?? e.duration) || 0, o = Math.min(a, Number(e.position) || 0), s = (e, n, r, i = "flat", a = {}) => Y("button", {
		class: i,
		"aria-label": e,
		title: e,
		onclick: () => t.send(r, a)
	}, n), c = !1;
	if (a > 0) {
		let e = Y("span", { class: "time" }, Et(o)), n = Y("input", {
			type: "range",
			min: "0",
			max: String(a),
			step: "1000",
			value: String(o),
			"aria-label": "Position"
		});
		n.style.setProperty("--done", `${o / a * 100}%`), Dt(n), n.addEventListener("input", () => {
			e.textContent = Et(Number(n.value)), n.style.setProperty("--done", `${Number(n.value) / a * 100}%`);
		}), n.addEventListener("change", () => t.send("seek", { seekValue: Number(n.value) })), c = Y("div", { class: "seek" }, e, n, Y("span", { class: "time" }, Et(a)));
	}
	let l = G(e.loopStatus) || "None", u = e.shuffleStatus === !0, d = Y("div", { class: "toggles" }, Y("button", {
		class: `flat toggle${u ? " on" : ""}`,
		"aria-pressed": String(u),
		"aria-label": "Shuffle",
		title: "Shuffle",
		onclick: () => t.send("shuffle.toggle")
	}, kt("shuffle")), Y("button", {
		class: `flat toggle${l === "None" ? "" : " on"}`,
		"aria-pressed": String(l !== "None"),
		"aria-label": `Repeat: ${l}`,
		title: `Repeat: ${l}`,
		onclick: () => t.send("repeat.toggle")
	}, kt("repeat", l === "Track" ? "1" : ""))), f = !1;
	if (typeof e.volume == "number") {
		let n = Y("input", {
			type: "range",
			min: "0",
			max: "100",
			step: "5",
			value: String(Math.round(e.volume * 100)),
			"aria-label": "Volume"
		});
		n.style.setProperty("--done", `${Math.round(e.volume * 100)}%`), Dt(n), n.addEventListener("input", () => n.style.setProperty("--done", `${n.value}%`)), n.addEventListener("change", () => t.send("volume.set", { percent: Number(n.value) / 100 })), f = Y("div", { class: "volume" }, kt("quiet"), n, kt("loud"));
	}
	let p = (Array.isArray(e.playlist) ? e.playlist : []).filter((e) => !!e && typeof e == "object"), m = Number(e.playlistPosition ?? -1), h = p.length > 1 && Y("ol", {
		class: "queue",
		"aria-label": "Queue"
	}, ...p.slice(0, 50).map((e, n) => Y("li", {
		class: n === m ? "current" : "",
		role: "button",
		tabindex: "0",
		onclick: () => t.send("play", {
			media: e,
			playlist: p
		})
	}, Y("span", { class: "n" }, String(n + 1)), Y("span", { class: "what" }, Y("strong", {}, G(e.title) || "…"), !K(e.artist) && Y("small", {}, G(e.artist)))))), g = r && Y("div", {
		class: "backdrop",
		"aria-hidden": "true"
	});
	return g && (g.style.backgroundImage = `url("${r.replace(/"/g, "%22")}")`), Q("player", g, Y("div", { class: "now" }, r ? Tt(Y("img", {
		src: r,
		alt: ""
	})) : Y("div", { class: "cover" }, "♪"), Y("div", { class: "what" }, Y("h1", {}, G(e.title) || "Playing"), !K(e.artist) && Y("p", {}, G(e.artist)))), c, Y("div", { class: "transport" }, s("Previous", "⏮", "previous", e.canPrev === !1 ? "flat dim" : "flat"), s(i ? "Pause" : "Play", i ? "❚❚" : "▶", i ? "pause" : "resume", "round"), s("Next", "⏭", "next", e.canNext === !1 ? "flat dim" : "flat")), Y("div", { class: "more" }, d, f), h);
};
function jt(e, t) {
	Lt[e] = t;
}
var Mt = (e) => ({
	alarmIndex: e.alarmIndex,
	alarmContext: "overview",
	alarmName: e.alarmName
}), Nt = (e) => G(e).replace(/\.openvoiceos$/, "").replace(/\.[a-z0-9_-]+$/, "").replace(/^(ovos-skill-|skill-ovos-|skill-)/, "").replace(/[-_]+/g, " ").trim(), Pt = (e) => {
	let t = e && typeof e == "object" ? e.data : void 0;
	return (Array.isArray(t) ? t : []).filter((e) => !!e && typeof e == "object");
};
function Ft(e, t, n, r) {
	let i = {
		send: r.send,
		fault: () => {}
	}, a = Z(e.image, i) ?? Z(e.source, i), o = pt(e.duration) ? `${Math.floor(pt(e.duration) / 6e4)}:${String(Math.floor(pt(e.duration) / 1e3 % 60)).padStart(2, "0")}` : "";
	return Y("li", {
		class: `${t && e.uri === t ? "current" : ""}`,
		role: "button",
		tabindex: "0",
		onclick: () => r.send(n, { playlistData: e })
	}, a ? Tt(Y("img", {
		src: a,
		alt: ""
	})) : Y("div", { class: "cover small" }, "♪"), Y("div", {}, Y("strong", {}, G(e.track) || "Untitled"), Y("span", {}, [Nt(e.album), o].filter(Boolean).join(" · "))));
}
var It = (e, t) => {
	let n = Pt(e.playlistModel), r = new Set(n.map((e) => e.uri)), i = Pt(e.searchModel).filter((e) => !r.has(e.uri)), a = G(e.uri);
	return Q("list ocp", Y("h1", {}, n.length ? "Playlist" : "Search results"), Y("ul", {}, ...n.map((e) => Ft(e, a, "playlist.play", t)), ...n.length && i.length ? [Y("li", { class: "section" }, "Search results")] : [], ...i.map((e) => Ft(e, a, "search.play", t))));
}, Lt = {
	"ovos-skill-date-time.openvoiceos/time": (e) => {
		let { time: t, ampm: n } = xt(e);
		return Q("clock", Y("time", { class: "big" }, t), n && Y("p", { class: "ampm" }, n), Y("p", {}, G(e.date_string)));
	},
	"ovos-skill-date-time.openvoiceos/date": (e) => Q("clock", Y("p", { class: "weekday" }, G(e.weekday_string).replace(/^./, (e) => e.toUpperCase())), Y("span", { class: "big" }, G(e.daymonth_string ?? e.date_string)), Y("p", { class: "muted" }, G(e.year_string)), !K(e.location_string) && Y("p", { class: "muted" }, G(e.location_string))),
	"ovos-skill-weather.openvoiceos/CurrentWeather": St(!1),
	"ovos-skill-weather.openvoiceos/SingleDay": St(!0),
	"ovos-skill-weather.openvoiceos/DailyForecast": Ct(!1),
	"ovos-skill-weather.openvoiceos/HourlyForecast": Ct(!0),
	"ovos-skill-weather.openvoiceos/SunriseSunset": (e) => Q("weather skill", Y("h1", {}, G(e.currentTimezone)), bt(e), Y("ul", { class: "chips" }, yt(K(e.sunrise) ? ft : G(e.sunrise), "sunrise 🌅"), yt(K(e.sunset) ? ft : G(e.sunset), "sunset 🌇"))),
	"ovos-skill-alerts.openvoiceos/Timer": (e, t) => {
		let n = e.activeTimers, r = (Array.isArray(n?.timers) ? n.timers : []).filter((e) => e && typeof e == "object"), i = Date.now();
		return Q("timer", ...r.map((e) => {
			let n = Y("time", { class: r.length > 1 ? "mid" : "big" }), a = wt(e.timeDelta);
			return Y("div", { class: `alert${e.expired === !0 ? " done" : ""}` }, Y("h1", {}, G(e.timerName) || "Timer"), _n(n, () => {
				if (e.expired === !0 || a === null) return void (n.textContent = G(e.timeDelta) || "Time's up");
				let t = Math.max(0, a - Math.floor((Date.now() - i) / 1e3)), r = Math.floor(t / 3600), o = Math.floor(t % 3600 / 60), s = t % 60;
				n.textContent = `${r ? `${r}:${String(o).padStart(2, "0")}` : o}:${String(s).padStart(2, "0")}`;
			}), Y("button", {
				class: "flat",
				"aria-label": e.expired === !0 ? "Stop" : "Cancel",
				onclick: () => t.send("ovos.alerts.cancel_timer", { timer: e })
			}, e.expired === !0 ? "■" : "✕"));
		}));
	},
	"ovos-skill-alerts.openvoiceos/AlarmsOverviewCard": (e, t) => {
		let n = (Array.isArray(e.activeAlarms) ? e.activeAlarms : []).filter((e) => e && typeof e == "object");
		return Q("list alarms", Y("h1", {}, "Alarms"), Y("ul", {}, ...n.map((e) => Y("li", { class: e.alarmExpired === !0 ? "done" : "" }, Y("div", {}, Y("strong", {}, `${G(e.alarmTime)} ${G(e.alarmAmPm)}`.trim()), Y("span", {}, [G(e.alarmName) || "Alarm", G(e.alarmRepeatStr)].filter(Boolean).join(" · "))), e.alarmExpired === !0 && Y("button", {
			class: "flat",
			"aria-label": "Snooze",
			onclick: () => t.send("ovos.alerts.snooze_alarm", Mt(e))
		}, "💤"), Y("button", {
			class: "flat",
			"aria-label": "Cancel",
			onclick: () => t.send("ovos.alerts.cancel_alarm", Mt(e))
		}, "✕")))));
	},
	"ovos-skill-alerts.openvoiceos/ListView": (e) => {
		let t = Array.isArray(e.items) ? e.items : [];
		return Q("list", !K(e.header) && Y("h1", {}, G(e.header)), Y("ul", {}, ...t.map((e) => e && typeof e == "object" ? Y("li", {}, Y("div", {}, Y("strong", {}, G(e.main)), !K(e.secondary) && Y("span", {}, G(e.secondary)))) : Y("li", {}, Y("div", {}, Y("strong", {}, G(e)))))));
	},
	"ovos.common_play/PlayerLoader": At,
	"ovos.common_play/OVOSSyncPlayer": At,
	"ovos.common_play/SuggestionsView": It,
	"ovos.common_play/PlaylistView": (e, t) => It({
		...e,
		playlistModel: e.playlistModel ?? { data: Array.isArray(e.playlist) ? e.playlist : [] }
	}, t),
	"ovos.common_play/Home": (e, t) => {
		let n = (Array.isArray(e.skillCards) ? e.skillCards : []).filter((e) => !!e && typeof e == "object");
		if (n.length) return Q("grid ocp", Y("h1", {}, "Media"), Y("div", { class: "tiles" }, ...n.slice(0, 6).map((e) => {
			let n = Z(e.image, {
				send: t.send,
				fault: () => {}
			});
			return Y("figure", {}, n ? Y("img", {
				src: n,
				alt: ""
			}) : Y("div", { class: "plain" }), Y("figcaption", {}, G(e.title) || Nt(e.skill_id)));
		})));
		let r = G(e.uri);
		return Q("list ocp", Y("h1", {}, "Recent"), Y("ul", {}, ...Pt(e.playlistModel).map((e) => Ft(e, r, "playlist.play", t))));
	},
	"ovos.common_play/busy": () => Q("loading", Y("div", {
		class: "spinner",
		"aria-hidden": "true"
	}), Y("p", {}, "Looking for something to play…"))
}, Rt = /^(https?:\/\/|mailto:)/i;
function zt(e, t) {
	let n = [], r = "", i = () => {
		r && n.push(r), r = "";
	}, a = 0;
	for (; a < e.length;) {
		let o = e[a], s = e.slice(a), c;
		if (o === "\\" && a + 1 < e.length && /[\\`*_[\]()#!|>~-]/.test(e[a + 1])) r += e[a + 1], a += 2;
		else if (o === "`" && (c = /^(`+)([\s\S]*?[^`])\1(?!`)/.exec(s))) i(), n.push(Y("code", {}, c[2].trim() || c[2])), a += c[0].length;
		else if (o === "!" && (c = /^!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/.exec(s))) {
			i();
			let e = Z(c[2], t, "a picture in the markdown");
			n.push(e ? Y("img", {
				src: e,
				alt: c[1]
			}) : c[1]), a += c[0].length;
		} else if (o === "[" && (c = /^\[((?:[^\]\\]|\\.)*)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/.exec(s))) {
			i();
			let e = zt(c[1], t);
			n.push(Rt.test(c[2]) ? Y("a", {
				href: c[2],
				target: "_blank",
				rel: "noopener noreferrer"
			}, ...e) : Y("span", {}, ...e)), a += c[0].length;
		} else (o === "*" || o === "_") && (c = (o === "*" ? /^\*\*(?=\S)([\s\S]*?\S)\*\*/ : /^__(?=\S)([\s\S]*?\S)__(?!\w)/).exec(s)) ? (i(), n.push(Y("strong", {}, ...zt(c[1], t))), a += c[0].length) : (o === "*" || o === "_") && (o === "*" || !/\w/.test(e[a - 1] ?? "")) && (c = (o === "*" ? /^\*(?=\S)([\s\S]*?\S)\*/ : /^_(?=\S)([\s\S]*?\S)_(?!\w)/).exec(s)) ? (i(), n.push(Y("em", {}, ...zt(c[1], t))), a += c[0].length) : o === "~" && (c = /^~~(?=\S)([\s\S]*?\S)~~/.exec(s)) ? (i(), n.push(Y("del", {}, ...zt(c[1], t))), a += c[0].length) : o === "\n" ? (/ {2,}$/.test(r) || r.endsWith("\\") ? (r = r.replace(/(\s{2,}|\\)$/, ""), i(), n.push(Y("br"))) : r += " ", a++) : (r += o, a++);
	}
	return i(), n;
}
var q = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/, Bt = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/, Vt = /^\s{0,3}(```+|~~~+)\s*([\w+-]*)\s*$/, Ht = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/, Ut = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/, Wt = (e) => e.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((e) => e.trim().replace(/\\\|/g, "|"));
function Gt(e, t) {
	let n = q.exec(e[0]), r = n[1].length, i = /\d/.test(n[2]), a = i ? parseInt(n[2], 10) : 1, o = Y(i ? "ol" : "ul", i && a !== 1 ? { start: String(a) } : {}), s = null, c = [];
	for (let t of e) {
		let e = q.exec(t);
		e && e[1].length <= r + 1 ? (s = [e[3]], c.push(s)) : s && s.push(t.length > r ? t.slice(Math.min(t.search(/\S|$/), r + 2)) : t.trim());
	}
	for (let e of c) {
		let n = e.findIndex((e, t) => t > 0 && q.test(e)), r = Y("li", {}, ...zt((n < 0 ? e : e.slice(0, n)).join("\n"), t));
		n > 0 && r.append(Gt(e.slice(n), t)), o.append(r);
	}
	return o;
}
function Kt(e, t) {
	let n = [], r = 0, i = (e) => e === void 0 || !e.trim();
	for (; r < e.length;) {
		let a = e[r];
		if (i(a)) {
			r++;
			continue;
		}
		let o;
		if (o = Vt.exec(a)) {
			let t = e.findIndex((e, t) => t > r && e.trim().startsWith(o[1])), i = e.slice(r + 1, t < 0 ? e.length : t);
			n.push(Y("pre", {}, Y("code", o[2] ? { "data-lang": o[2] } : {}, i.join("\n")))), r = t < 0 ? e.length : t + 1;
			continue;
		}
		if (o = Ht.exec(a)) {
			n.push(Y(`h${o[1].length}`, {}, ...zt(o[2], t))), r++;
			continue;
		}
		if (Bt.test(a)) {
			n.push(Y("hr")), r++;
			continue;
		}
		if (/^\s{0,3}>/.test(a)) {
			let a = [];
			for (; r < e.length && !i(e[r]) && (/^\s{0,3}>/.test(e[r]) || a.length) && (/^\s{0,3}>/.test(e[r]) || !q.test(e[r]) && !Ht.test(e[r]));) a.push(e[r].replace(/^\s{0,3}>\s?/, "")), r++;
			n.push(Y("blockquote", {}, ...Kt(a, t)));
			continue;
		}
		if (a.includes("|") && Ut.test(e[r + 1] ?? "") && e[r + 1].includes("-")) {
			let o = Wt(a), s = Wt(e[r + 1]).map((e) => e.startsWith(":") && e.endsWith(":") ? "center" : e.endsWith(":") ? "right" : ""), c = (e) => s[e] ? { style: `text-align:${s[e]}` } : {}, l = [];
			for (r += 2; r < e.length && !i(e[r]) && e[r].includes("|");) l.push(Wt(e[r++]));
			n.push(Y("div", { class: "md-table" }, Y("table", {}, Y("thead", {}, Y("tr", {}, ...o.map((e, n) => Y("th", c(n), ...zt(e, t))))), Y("tbody", {}, ...l.map((e) => Y("tr", {}, ...o.map((n, r) => Y("td", c(r), ...zt(e[r] ?? "", t)))))))));
			continue;
		}
		if (q.test(a)) {
			let o = q.exec(a)[1].length, s = (e) => /\d/.test(q.exec(e)[2]), c = s(a), l = [];
			for (; r < e.length;) {
				let t = e[r];
				if (l.length && q.test(t) && q.exec(t)[1].length <= o + 1 && s(t) !== c) break;
				if (i(t)) {
					let t = e[r + 1];
					if (t !== void 0 && (q.test(t) || /^\s{2,}\S/.test(t)) && (q.exec(t)?.[1].length ?? 99) >= o) {
						r++;
						continue;
					}
					break;
				}
				if (!q.test(t) && l.length && (Ht.test(t) || Vt.test(t) || Bt.test(t))) break;
				l.push(t), r++;
			}
			n.push(Gt(l, t));
			continue;
		}
		let s = [];
		for (; r < e.length && !i(e[r]);) {
			let i = e[r];
			if (s.length && /^\s{0,3}(=+|-+)\s*$/.test(i)) {
				n.push(Y(i.includes("=") ? "h1" : "h2", {}, ...zt(s.join("\n"), t))), s.length = 0, r++;
				break;
			}
			if (s.length && (Ht.test(i) || Vt.test(i) || q.test(i) || /^\s{0,3}>/.test(i) || Bt.test(i))) break;
			s.push(i), r++;
		}
		s.length && n.push(Y("p", {}, ...zt(s.join("\n").trim(), t)));
	}
	return n;
}
function qt(e, t) {
	return Y("div", { class: "md" }, ...Kt(String(e ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n"), t));
}
// src/pages.ts
var Jt = "ovos-page/1";
function Yt(e, t) {
	let n = e.trim();
	if (n === ".") return t[0];
	let r = n.replace(/^\./, "").split(".");
	for (let e of t) {
		let t = e;
		for (let e of r) t = typeof t == "object" && t ? t[e] : void 0;
		if (t !== void 0) return t;
		if (n.startsWith(".")) return;
	}
}
var Xt = /^\s*\{\{([^}]+)\}\}\s*$/;
function Zt(e, t) {
	if (typeof e != "string") return e;
	let n = Xt.exec(e);
	return n ? Yt(n[1], t) : e.replace(/\{\{([^}]+)\}\}/g, (e, n) => {
		let r = Yt(n, t);
		return r == null || r === "None" ? "" : typeof r == "object" ? JSON.stringify(r) : String(r);
	});
}
var J = (e, t) => {
	let n = Zt(e, t);
	return n == null || n === "None" ? "" : String(n);
}, Qt = (e) => !(e == null || e === "" || e === !1 || e === 0 || e === "None" || Array.isArray(e) && !e.length), $t = (e, t, n) => Array.isArray(e.children) ? e.children.map((e) => nn(e, t, n)) : [];
function en(e, t) {
	let n = (e, n) => {
		let r = Number(Zt(e, t));
		return Number.isFinite(r) ? r : n;
	}, r = n(e.min, 0), i = n(e.max, 100), a = Math.min(i, Math.max(r, n(e.value, r))), o = i > r ? (a - r) / (i - r) : 0, s = Math.PI * 40, c = "http://www.w3.org/2000/svg", l = document.createElementNS(c, "svg");
	l.setAttribute("viewBox", "0 0 100 56"), l.setAttribute("aria-hidden", "true");
	for (let [e, t] of [["track", s], ["fill", s * o]]) {
		let n = document.createElementNS(c, "path");
		n.setAttribute("d", "M 10 50 A 40 40 0 0 1 90 50"), n.setAttribute("class", e), n.setAttribute("stroke-dasharray", `${t} ${s}`), l.append(n);
	}
	return Y("div", { class: "gauge" }, l, Y("strong", {}, J(e.title, t)), e.label !== void 0 && Y("span", { class: "label" }, J(e.label, t)), e.subtitle !== void 0 && Y("span", { class: "muted" }, J(e.subtitle, t)));
}
var tn = {
	heading: (e, t) => Y("h1", {}, J(e.text, t)),
	text: (e, t) => Y("p", { class: `body${e.muted ? " muted" : ""}${e.size === "large" ? " large" : ""}` }, J(e.text, t)),
	markdown: (e, t, n) => qt(J(e.text, t), n),
	big: (e, t) => Y("span", { class: "big" }, J(e.text, t)),
	image: (e, t, n) => {
		let r = Z(Zt(e.src, t), n, "src");
		return r ? Y("img", {
			src: r,
			alt: J(e.alt ?? "", t),
			style: `object-fit:${e.fit === "cover" ? "cover" : "contain"}`
		}) : null;
	},
	row: (e, t, n) => Y("div", { class: "p-row" }, ...$t(e, t, n)),
	column: (e, t, n) => Y("div", { class: "p-column" }, ...$t(e, t, n)),
	chips: (e, t) => Y("ul", { class: "chips" }, ...(Array.isArray(e.items) ? e.items : []).map((e) => Y("li", {}, Y("strong", {}, J(e.value, t)), Y("span", {}, J(e.label, t))))),
	list: (e, t, n) => {
		let r = Zt(e.each, t), i = Array.isArray(r) ? r : [], a = e.item ?? {};
		return Y("ul", { class: e.style === "tiles" ? "forecast" : e.style === "grid" ? "p-grid" : e.style === "gauges" ? "p-gauges" : e.style === "tabs" ? "p-tabs" : "p-list" }, ...i.map((r) => {
			let i = [r, ...t], o = a.image === void 0 ? void 0 : Z(Zt(a.image, i), n, "image"), s = a.on !== void 0 && Qt(Zt(a.on, i)), c = s ? { class: "on" } : {};
			if (a.event !== void 0) {
				let e = a.data ?? {}, t = Object.fromEntries(Object.entries(e).map(([e, t]) => [e, Zt(t, i)])), r = () => n.send(String(a.event), t);
				Object.assign(c, {
					role: "button",
					tabindex: "0",
					class: `tap${s ? " on" : ""}`,
					onclick: r,
					onkeydown: (e) => {
						let t = e.key;
						(t === "Enter" || t === " ") && (e.preventDefault(), r());
					}
				}), a.on !== void 0 && (c["aria-pressed"] = String(s));
			}
			return e.style === "gauges" ? Y("li", c, en(a, i)) : Y("li", c, o && Y("img", {
				src: o,
				alt: ""
			}), a.label !== void 0 && Y("span", { class: "label" }, J(a.label, i)), Y("strong", {}, J(a.title, i)), a.subtitle !== void 0 && Y("span", { class: "muted" }, J(a.subtitle, i)));
		}));
	},
	button: (e, t, n) => {
		let r = e.data ?? {}, i = Object.fromEntries(Object.entries(r).map(([e, n]) => [e, Zt(n, t)]));
		return Y("button", { onclick: () => n.send(String(e.event ?? "button"), i) }, J(e.label, t));
	},
	buttons: (e, t, n) => Y("div", { class: "answers" }, ...$t(e, t, n)),
	spacer: () => Y("div", { class: "p-spacer" })
};
function nn(e, t, n) {
	if (!e || typeof e != "object" || e.if !== void 0 && !Qt(Zt(e.if, t))) return "";
	let r = tn[e.type];
	return r ? r(e, t, n) ?? "" : (n.fault(`a page block of type ${String(e.type)} is not known; left out`), "");
}
function rn(e) {
	let t = e;
	if (!t || t.format !== "ovos-page/1") throw Error(`a page must say format ${Jt}`);
	if (!Array.isArray(t.children)) throw Error("a page needs children");
	return t;
}
function an(e, t, n) {
	return Q(`p ${e.align === "top" ? "p-top" : "p-center"}`, ...e.children.map((e) => nn(e, [t], n)));
}
var on = (e) => (t, n) => an(e, t, n);
function sn(e) {
	return async (t, n) => {
		let r = e.replace("{skill}", encodeURIComponent(t)).replace("{page}", encodeURIComponent(n));
		if (!/^https?:/.test(new URL(r, location.href).protocol)) throw Error("pages come over http(s)");
		let i = await fetch(r);
		if (i.status === 404) return null;
		if (!i.ok) throw Error(`${r} answered ${i.status}`);
		return i.json();
	};
}
// src/templates.ts
function Y(e, t = {}, ...n) {
	let r = document.createElement(e);
	for (let [e, n] of Object.entries(t)) typeof n == "function" ? r.addEventListener(e.slice(2).toLowerCase(), n) : n === !0 ? r.setAttribute(e, "") : n !== !1 && r.setAttribute(e, n);
	for (let e of n) e && r.append(e);
	return r;
}
var X = (e, t, n, r = !1) => {
	let i = e[t];
	if (i == null) r && n.fault(`${t} is missing`);
	else {
		if (typeof i == "string") return i;
		if (typeof i == "number" || typeof i == "boolean") return n.fault(`${t} should be a string`), String(i);
		n.fault(`${t} should be a string`);
	}
};
function Z(e, t, n = "image") {
	if (e != null && e !== "") {
		if (typeof e == "string" && (/^https?:\/\//.test(e) || e.startsWith("data:image/"))) return e;
		t.fault(`${n} must be an http(s) URL or a data:image/ URI`);
	}
}
var cn = (e, t, n) => {
	let r = e[t];
	return r == null ? [] : Array.isArray(r) ? r.filter((e) => typeof e == "object" && !!e) : (n.fault(`${t} should be a list`), []);
}, ln = (e, t) => {
	let n = X(e, "title", t);
	return n ? Y("h1", {}, n) : null;
}, un = {
	tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
	credit: "© OpenStreetMap contributors"
};
function dn(e, t = un.credit) {
	un.tiles = e, un.credit = t;
}
function fn(e, t, n) {
	let r = 256 * 2 ** n, i = Math.sin(Math.max(-85.0511, Math.min(85.0511, e)) * Math.PI / 180);
	return [(t + 180) / 360 * r, (.5 - Math.log((1 + i) / (1 - i)) / (4 * Math.PI)) * r];
}
function pn(e, t, n) {
	let r = Math.max(2, Math.min(18, Math.round(n))), i = Y("div", {
		class: "tiles",
		"aria-hidden": "true"
	}), a = () => {
		let [n, a] = fn(e, t, r), o = Math.floor(n / 256), s = Math.floor(a / 256), c = 2 ** r, l = [];
		for (let e = -3; e <= 3; e++) for (let t = -4; t <= 4; t++) {
			let i = ((o + t) % c + c) % c, u = s + e;
			if (u < 0 || u >= c) continue;
			let d = Y("img", {
				src: un.tiles.replace("{z}", String(r)).replace("{x}", String(i)).replace("{y}", String(u)),
				alt: "",
				draggable: "false",
				loading: "lazy"
			});
			d.style.left = `${(o + t) * 256 - n}px`, d.style.top = `${u * 256 - a}px`, d.addEventListener("error", () => d.remove(), { once: !0 }), l.push(d);
		}
		i.replaceChildren(...l);
	};
	a();
	let o = (e) => () => {
		r = Math.max(2, Math.min(18, r + e)), a();
	};
	return Y("div", {
		class: "map-view",
		"data-noswipe": ""
	}, i, Y("div", {
		class: "pin",
		"aria-hidden": "true"
	}), Y("div", { class: "zoom" }, Y("button", {
		"aria-label": "Zoom in",
		onclick: o(1)
	}, "+"), Y("button", {
		"aria-label": "Zoom out",
		onclick: o(-1)
	}, "−")), Y("small", { class: "credit" }, un.credit));
}
var mn = (e, t) => Y("div", { class: "bubble ask" }, e && Y("h1", { class: e.length <= 70 ? "q short" : "q" }, e), t);
function hn(e) {
	let t = /^data:image\/svg\+xml(;base64)?,(.*)$/s.exec(e);
	if (!t) return "";
	let n;
	try {
		n = t[1] ? new TextDecoder().decode(Uint8Array.from(atob(t[2]), (e) => e.charCodeAt(0))) : decodeURIComponent(t[2]);
	} catch {
		return "";
	}
	let r = [...n.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((e) => e[1].replace(/<[^>]*>/g, "")), i = document.createElement("textarea");
	return i.innerHTML = r.join(" ").slice(0, 2e4), i.value;
}
var Q = (e, ...t) => Y("section", { class: `page ${e}` }, ...t), gn = (e) => e.toLocaleTimeString([], {
	hour: "2-digit",
	minute: "2-digit"
});
function _n(e, t) {
	t();
	let n = setInterval(() => e.isConnected ? t() : clearInterval(n), 1e3);
	return e;
}
function vn(e) {
	let t = Math.max(0, Math.round(e));
	return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
var yn = {
	SYSTEM_loading: (e, t) => Q("loading", Y("div", {
		class: "spinner",
		"aria-hidden": "true"
	}), Y("p", {}, X(e, "label", t) ?? "Loading…")),
	SYSTEM_status: (e, t) => {
		let n = e.success !== !1 && e.status !== !1;
		return Q("status", Y("div", {
			class: `mark ${n ? "ok" : "bad"}`,
			"aria-hidden": "true"
		}, n ? "✓" : "✕"), Y("p", {}, X(e, "label", t) ?? ""));
	},
	SYSTEM_error: (e, t) => Q("error", Y("div", {
		class: "mark bad",
		"aria-hidden": "true"
	}, "!"), Y("h1", {}, X(e, "label", t, !0) ?? "Something went wrong"), X(e, "detail", t) && Y("p", {}, X(e, "detail", t))),
	SYSTEM_text: (e, t) => {
		let n = X(e, "text", t, !0) ?? "", r = e.format === "markdown";
		return Q(r ? "text markdown" : "text", ln(e, t), r ? qt(n, t) : Y("p", { class: "body" }, n));
	},
	SYSTEM_image: (e, t) => {
		let n = Z(e.image, t);
		!n && e.image === void 0 && t.fault("image is missing");
		let r = X(e, "fill", t) ?? "PreserveAspectFit", i = /Crop/.test(r) ? "cover" : r === "Stretch" ? "fill" : "contain", a = X(e, "background_color", t), o = e.frame === !0, s = n ? Y("img", {
			src: n,
			alt: X(e, "caption", t) ?? "",
			style: `object-fit:${i}`
		}) : Y("p", { class: "muted" }, "Image unavailable"), c = Q(o ? "image framed" : "image", ln(e, t), o && n ? Y("div", { class: "frame" }, s) : s, X(e, "caption", t) && Y("p", { class: "caption" }, X(e, "caption", t)));
		return o && (c.dataset.bubbles = ""), a && /^(#[0-9a-f]{3,8}|[a-z]+|rgba?\([^;{}]*\))$/i.test(a.trim()) && ((o && c.querySelector(".frame") || c).style.background = a.trim()), n && (c.dataset.says = hn(n)), c;
	},
	SYSTEM_list: (e, t) => Q("list", ln(e, t), Y("ul", {}, ...cn(e, "items", t).map((e) => {
		let n = Z(e.image, t), r = X(e, "title", t, !0), i = X(e, "subtitle", t);
		return Y("li", {}, n && Y("img", {
			src: n,
			alt: ""
		}), Y("div", {}, Y("strong", {}, r ?? i ?? ""), r && i && Y("span", {}, i)));
	}))),
	SYSTEM_grid: (e, t) => Q("grid", ln(e, t), Y("div", { class: "tiles" }, ...cn(e, "items", t).map((e) => {
		let n = Z(e.image, t);
		return n || t.fault("a grid item has no usable image"), Y("figure", {}, n ? Y("img", {
			src: n,
			alt: ""
		}) : Y("div", { class: "plain" }), X(e, "title", t) && Y("figcaption", {}, X(e, "title", t)));
	}))),
	SYSTEM_table: (e, t) => {
		let n = Array.isArray(e.columns) ? e.columns.map(String) : (t.fault("columns is missing"), []), r = Array.isArray(e.rows) ? e.rows : (t.fault("rows is missing"), []), i = (e) => n.length ? Array.from({ length: n.length }, (t, n) => e[n] ?? "") : e;
		return Q("table", ln(e, t), Y("div", { class: "scroll" }, Y("table", {}, n.length ? Y("thead", {}, Y("tr", {}, ...n.map((e) => Y("th", { scope: "col" }, e)))) : null, Y("tbody", {}, ...r.length ? r.map((e) => Y("tr", {}, ...i(Array.isArray(e) ? e : [e]).map((e) => Y("td", {}, String(e))))) : [Y("tr", {}, Y("td", {}, "No rows"))]))));
	},
	SYSTEM_html: (e, t) => Q("frame", Y("iframe", {
		sandbox: "allow-scripts",
		srcdoc: X(e, "html", t, !0) ?? "",
		title: "Skill page"
	})),
	SYSTEM_url: (e, t) => {
		let n = X(e, "url", t, !0) ?? "";
		return Q("frame", /^https?:\/\//.test(n) ? Y("iframe", {
			sandbox: "allow-scripts allow-same-origin",
			src: n,
			title: "Web page"
		}) : Y("p", { class: "muted" }, "Page unavailable"));
	},
	SYSTEM_clock: () => {
		let e = Y("time", { class: "big" });
		return Q("clock", _n(e, () => e.textContent = gn(/* @__PURE__ */ new Date())));
	},
	SYSTEM_timer: (e, t) => {
		let n = typeof e.end_time == "number" ? e.end_time : (t.fault("end_time is missing"), NaN), r = e.count_up === !0, i = Y("time", { class: "big" });
		return Q("timer", X(e, "label", t) && Y("h1", {}, X(e, "label", t)), _n(i, () => {
			if (Number.isNaN(n)) return void (i.textContent = "--:--");
			let e = n - Date.now() / 1e3;
			i.textContent = r ? vn(Math.max(0, -e)) : e > 0 ? vn(e) : `Time's up +${vn(-e)}`;
		}));
	},
	SYSTEM_weather: (e, t) => {
		let n = e.current_temp;
		n === void 0 && t.fault("current_temp is missing");
		let r = Z(e.icon, t, "icon"), i = cn(e, "forecast", t).slice(0, 3);
		return Q("weather", X(e, "location", t) && Y("h1", {}, X(e, "location", t)), Y("div", { class: "now" }, r && Y("img", {
			src: r,
			alt: ""
		}), Y("span", { class: "big" }, n === void 0 ? "" : `${n}°`)), Y("p", {}, X(e, "condition", t, !0) ?? ""), (e.min_temp !== void 0 || e.max_temp !== void 0) && Y("p", { class: "muted" }, `${e.min_temp ?? "–"}° / ${e.max_temp ?? "–"}°`), i.length > 0 && Y("ul", { class: "forecast" }, ...i.map((e) => Y("li", {}, Y("strong", {}, typeof e.time == "number" ? (/* @__PURE__ */ new Date(e.time * 1e3)).toLocaleDateString([], { weekday: "short" }) : ""), `${e.min_temp ?? ""}°–${e.max_temp ?? ""}°`))));
	},
	SYSTEM_audio_player: (e, t) => {
		let n = Z(e.image, t), r = e.playing === !0, i = [X(e, "artist", t), X(e, "album", t)].filter(Boolean).join(" · "), a = Y("button", {
			class: "round",
			"aria-label": r ? "Pause" : "Play",
			onclick: () => t.send(r ? "ovos.common_play.pause" : "ovos.common_play.resume")
		}, r ? "❚❚" : "▶");
		return Q("player", n ? Y("img", {
			src: n,
			alt: ""
		}) : Y("div", { class: "cover" }), Y("h1", {}, X(e, "title", t, !0) ?? ""), i && Y("p", {}, i), a);
	},
	SYSTEM_video_player: (e, t) => Q("player", Y("div", { class: "cover" }, "▶"), Y("h1", {}, X(e, "title", t) ?? String(e.uri ?? "").split("/").pop() ?? ""), Y("p", { class: "muted" }, "Video is not shown on this display.")),
	SYSTEM_media_player: (e, t) => yn.SYSTEM_audio_player({
		title: e.media_title,
		artist: e.media_artist,
		album: e.media_album,
		image: e.media_image,
		playing: e.media_playback_state === "playing" || e.media_playback_state === 1
	}, t),
	SYSTEM_map: (e, t) => {
		let n = Number(e.latitude), r = Number(e.longitude), i = Math.abs(n) <= 90 && Math.abs(r) <= 180;
		i || t.fault("latitude or longitude out of range");
		let a = X(e, "label", t) ?? "", o = Y("p", { class: "muted" }, i ? `${n.toFixed(4)}, ${r.toFixed(4)}` : "Location unavailable");
		return !i || !un.tiles ? Q("map", Y("div", {
			class: "mark",
			"aria-hidden": "true"
		}, "⌖"), Y("h1", {}, a), o) : Q("map", pn(n, r, Number(e.zoom) || 13), Y("div", { class: "map-text" }, Y("h1", {}, a), o));
	},
	SYSTEM_confirm: (e, t) => Q("confirm", mn(X(e, "question", t, !0) ?? "", Y("div", { class: "answers" }, Y("button", { onclick: () => t.send("confirm", { answer: !0 }) }, X(e, "yes_label", t) ?? "Yes"), Y("button", { onclick: () => t.send("confirm", { answer: !1 }) }, X(e, "no_label", t) ?? "No")))),
	SYSTEM_select: (e, t) => cn(e, "items", t).some((e) => Z(e.image, {
		send: () => {},
		fault: () => {}
	})) ? xn(e, t) : Sn(e, t),
	SYSTEM_input: (e, t) => {
		let n = Y("input", {
			type: e.secret === !0 ? "password" : "text",
			id: "answer",
			placeholder: X(e, "placeholder", t) ?? "",
			autocomplete: "off"
		});
		return Q("input", Y("form", { onsubmit: (e) => (e.preventDefault(), t.send("input", { text: n.value })) }, Y("label", { for: "answer" }, X(e, "prompt", t, !0) ?? ""), n, Y("button", { type: "submit" }, "Send")));
	}
}, bn = (e, t) => cn(e, "items", t).filter((e) => {
	let n = typeof e.label == "string" && (typeof e.value == "string" || typeof e.value == "number");
	return n || t.fault("a select item needs a label and a string or number value"), n;
});
function xn(e, t) {
	let n = Q("select pictures", Y("div", { class: "cards" }, ...bn(e, t).map((e) => {
		let n = Z(e.image, t);
		return Y("button", {
			class: "card",
			onclick: () => t.send("select", { value: e.value })
		}, Y("span", { class: "frame" }, n ? Y("img", {
			src: n,
			alt: ""
		}) : Y("span", { class: "plain" })), Y("span", { class: "label" }, String(e.label)));
	})));
	return n.dataset.bubbles = "", n.dataset.ask = X(e, "prompt", t, !0) ?? "", n;
}
var Sn = (e, t) => Q("select", mn(X(e, "prompt", t, !0) ?? "", Y("div", { class: "answers column" }, ...bn(e, t).map((e) => {
	let n = Z(e.image, t);
	return Y("button", { onclick: () => t.send("select", { value: e.value }) }, n && Y("img", {
		src: n,
		alt: ""
	}), String(e.label));
})))), Cn = /* @__PURE__ */ new Set(["SYSTEM_face"]);
yn.SYSTEM_animated_image = yn.SYSTEM_image, yn.SYSTEM_page = (e, t) => {
	try {
		return an(rn(e.page), e, t);
	} catch (e) {
		return t.fault(`page: ${e.message}`), Q("text", Y("p", { class: "muted" }, ""));
	}
};
function wn(e, t, n, r = "") {
	let i = Lt[`${r}/${e}`];
	if (i) return i(t, n);
	let a = yn[e];
	return a ? a(t, n) : e.startsWith("SYSTEM_") ? null : Tn(t);
}
function Tn(e) {
	let t = {
		send: () => {},
		fault: () => {}
	}, n = (t) => typeof e[t] == "string" && e[t].trim() ? e[t] : void 0;
	if (typeof e.image == "string" && Z(e.image, t)) return yn.SYSTEM_image(e, t);
	let r = n("title") ?? n("header") ?? n("heading"), i = n("text") ?? n("body") ?? n("description") ?? n("caption") ?? n("label");
	return !r && !i ? null : Q("text", r && Y("h1", {}, r), i && Y("p", { class: "body" }, i));
}
var En = 3e3, Dn = 8e3, On = 2.6, kn = 70, An = 6e3, jn = class {
	mode;
	changed;
	now;
	el = Y("section", {
		class: "page speech",
		"aria-live": "polite"
	});
	bubble = Y("div", { class: "bubble" });
	queue = [];
	current = null;
	lines = 0;
	lastEnded = -1e400;
	timer;
	linger;
	startedAt = 0;
	duration = 0;
	open = !1;
	constructor(e, t, n = () => performance.now()) {
		this.mode = e, this.changed = t, this.now = n;
	}
	said(e) {
		let t = e.trim();
		t && this.mode !== "off" && this.queue.push(t);
	}
	started() {
		let e = this.queue.shift();
		if (e === void 0) return;
		let t = this.now() - this.lastEnded < En;
		if (!this.open && !(this.mode === "always" || e.length >= 90 || t)) return;
		clearTimeout(this.linger), this.open || (this.open = !0, this.bubble.replaceChildren(), this.el.replaceChildren(this.bubble), this.lines = 0, this.changed()), this.finishCurrent();
		let n = Y("p", { class: "line now" });
		this.bubble.append(n), this.lines++, this.current = {
			text: e,
			words: e.split(/\s+/),
			el: n,
			shown: 0
		}, this.size(), this.startedAt = this.now(), this.duration = this.current.words.length / On * 1e3, clearTimeout(this.linger), this.linger = setTimeout(() => this.ended(), this.duration + An), clearInterval(this.timer), this.timer = setInterval(() => this.tick(), 80), this.tick();
	}
	timing(e) {
		if (!this.current || !Array.isArray(e) || !e.length) return;
		let t = e[e.length - 1], n = Array.isArray(t) ? Number(t[1]) : NaN;
		Number.isFinite(n) && n > 0 && (this.duration = n * 1e3), Number.isFinite(n) && n > 0 && (clearTimeout(this.linger), this.linger = setTimeout(() => this.ended(), this.duration + An));
	}
	ended() {
		this.finishCurrent(), this.lastEnded = this.now(), this.open && (clearTimeout(this.linger), this.linger = setTimeout(() => this.close(), Dn));
	}
	close() {
		clearInterval(this.timer), clearTimeout(this.linger), this.current = null, this.queue = [], this.open && (this.open = !1, this.changed());
	}
	tick() {
		let e = this.current;
		if (!e) return;
		let t = this.duration > 0 ? Math.min(1, (this.now() - this.startedAt) / this.duration) : 1, n = Math.max(1, Math.ceil(t * e.words.length));
		n !== e.shown && (e.shown = n, e.el.textContent = e.words.slice(0, n).join(" "), this.el.scrollTop = this.el.scrollHeight), t >= 1 && this.finishCurrent();
	}
	size() {
		let e = [...this.bubble.children].filter((e) => !e.classList.contains("now")).map((e) => e.textContent ?? "").join(" ").length + (this.current?.text.length ?? 0);
		this.bubble.classList.toggle("short", e <= kn);
	}
	finishCurrent() {
		let e = this.current;
		e && (clearInterval(this.timer), e.el.textContent = e.text, e.el.classList.remove("now"), this.current = null);
	}
}, Mn = [
	"top-left",
	"top",
	"top-right",
	"bottom-left",
	"bottom",
	"bottom-right"
], Nn = 8, Pn = class {
	display;
	places = /* @__PURE__ */ new Map();
	observer;
	constructor(e) {
		this.display = e;
		for (let t of Mn) {
			let n = Y("div", {
				class: `slot slot-${t}`,
				"data-slot": t
			});
			this.places.set(t, n), e.append(n);
		}
		this.observer = new ResizeObserver(() => this.measure());
		for (let e of this.places.values()) this.observer.observe(e);
	}
	slot(e) {
		let t = this.places.get(e);
		if (!t) throw Error(`no shell place ${e}`);
		return t;
	}
	place(e, t) {
		return this.slot(e).append(t), this.measure(), () => {
			t.remove(), this.measure();
		};
	}
	icon(e, t) {
		let n = /^(https?:|data:image\/|\/|\.\/)/.test(t.icon), r = Y("button", {
			class: "shell-icon",
			"aria-label": t.label,
			title: t.label,
			onclick: () => t.onClick()
		}, n ? Y("img", {
			src: t.icon,
			alt: ""
		}) : Y("span", { "aria-hidden": "true" }, t.icon));
		return r.classList.toggle("badged", !!t.badge), {
			el: r,
			remove: this.place(e, r),
			setBadge: (e) => r.classList.toggle("badged", e)
		};
	}
	measure() {
		let e = this.display.getBoundingClientRect(), t = (e) => e.map((e) => this.places.get(e)).filter((e) => e.childElementCount).map((e) => e.getBoundingClientRect()), n = Math.max(0, ...t([
			"top-left",
			"top",
			"top-right"
		]).map((t) => t.bottom - e.top)), r = Math.max(0, ...t([
			"bottom-left",
			"bottom",
			"bottom-right"
		]).map((t) => e.bottom - t.top)), i = (e, t) => {
			t > 0 ? this.display.style.setProperty(`--gui1-inset-${e}`, `${Math.ceil(t + Nn)}px`) : this.display.style.removeProperty(`--gui1-inset-${e}`);
		};
		i("top", n), i("bottom", r);
	}
	stop() {
		this.observer.disconnect();
	}
}, Fn = "ovos-gui-1", In = "default", Ln = "ovos-gui-web/0.2.0a85", Rn = class extends Error {
	frame;
	constructor(e, t) {
		super(`malformed GUI-1 frame: ${t}`), this.frame = e;
	}
}, zn = (e = In, t = Ln) => ({
	type: "hello",
	protocol: Fn,
	version: 1,
	session_id: e,
	client: t
}), Bn = (e, t, n = {}) => ({
	type: "interaction",
	namespace: e,
	event: t,
	data: n
}), Vn = (e, t) => ({
	type: "focus",
	namespace: e,
	page_number: t
});
function $(e, t) {
	let n = e[t];
	if (typeof n != "string") throw new Rn(e, `${t} must be a string`);
	return n;
}
function Hn(e, t) {
	let n = e[t];
	if (typeof n != "number" || !Number.isInteger(n)) throw new Rn(e, `${t} must be an integer`);
	return n;
}
function Un(e, t) {
	let n = e[t];
	if (typeof n != "object" || !n || Array.isArray(n)) throw new Rn(e, `${t} must be an object`);
	return n;
}
function Wn(e) {
	let t = e.index, n = e.page_count;
	if (t !== void 0 || n !== void 0) {
		if (typeof t != "number" || typeof n != "number" || !Number.isInteger(t) || !Number.isInteger(n) || t < 0 || t >= n) throw new Rn(e, `index ${t} and page_count ${n} must come together, with 0 <= index < page_count`);
		return {
			index: t,
			count: n
		};
	}
}
function Gn(e) {
	if (typeof e != "object" || !e) throw new Rn(e, "stack entries must be objects");
	let t = e, n = t.template;
	if (n != null && typeof n != "string") throw new Rn(t, "template must be a string or null");
	return {
		skillId: $(t, "skill_id"),
		template: n ?? null,
		data: Un(t, "data"),
		entry: Wn(t)
	};
}
function Kn(e) {
	if (typeof e != "object" || !e || Array.isArray(e)) throw new Rn(e, "not an object");
	let t = e;
	switch (t.type) {
		case "welcome": return {
			type: "welcome",
			protocol: $(t, "protocol"),
			version: Hn(t, "version"),
			sessionId: $(t, "session_id"),
			server: $(t, "server")
		};
		case "error": return {
			type: "error",
			reason: $(t, "reason")
		};
		case "template": return {
			type: "template",
			skillId: $(t, "skill_id"),
			template: $(t, "template"),
			data: Un(t, "data"),
			sessionId: $(t, "session_id"),
			entry: Wn(t)
		};
		case "session_update": return {
			type: "session_update",
			skillId: $(t, "skill_id"),
			data: Un(t, "data"),
			sessionId: $(t, "session_id")
		};
		case "activated":
		case "deactivated": return {
			type: t.type,
			skillId: $(t, "skill_id"),
			sessionId: $(t, "session_id")
		};
		case "idle": return {
			type: "idle",
			sessionId: $(t, "session_id")
		};
		case "status": return {
			type: "status",
			eventName: $(t, "event_name"),
			data: Un(t, "data"),
			sessionId: $(t, "session_id")
		};
		case "snapshot": {
			let e = t.stack;
			if (!Array.isArray(e)) throw new Rn(t, "stack must be a list");
			let n = t.ambient === void 0 ? {} : Un(t, "ambient");
			return {
				type: "snapshot",
				sessionId: $(t, "session_id"),
				stack: e.map(Gn),
				ambient: Object.fromEntries(Object.entries(n).map(([e]) => [e, Un(n, e)]))
			};
		}
		default: throw new Rn(t, `unknown frame type ${String(t.type)}`);
	}
}
// src/gui1/client.ts
var qn = class {
	url;
	socket;
	onMessage = () => {};
	onClose = () => {};
	constructor(e) {
		this.url = e;
	}
	open() {
		return new Promise((e, t) => {
			let n = new WebSocket(this.url);
			this.socket = n, n.onopen = () => e(), n.onerror = () => t(/* @__PURE__ */ Error(`could not open ${this.url}`)), n.onmessage = (e) => this.onMessage(String(e.data)), n.onclose = () => this.onClose();
		});
	}
	send(e) {
		this.socket?.send(e);
	}
	close() {
		this.socket?.close();
	}
}, Jn = 3e3, Yn = 3e3, Xn = class {
	makeTransport;
	options;
	transport;
	welcomed = !1;
	stopped = !1;
	sessionId;
	constructor(e, t) {
		this.makeTransport = e, this.options = t, this.sessionId = t.sessionId ?? "default";
	}
	get connected() {
		return this.welcomed;
	}
	async connect() {
		let e = this.makeTransport();
		this.transport = e, this.welcomed = !1;
		let t, n = new Promise((n) => {
			t = setTimeout(() => n(!1), Jn), e.onMessage = (e) => {
				let t = this.decode(e);
				t && (this.welcomed ? this.deliver(t) : t.type === "welcome" && t.sessionId === this.sessionId ? (this.welcomed = !0, n(!0)) : (this.fault(`expected welcome for ${this.sessionId}, got ${t.type}`), n(!1)));
			}, e.onClose = () => {
				let e = this.welcomed;
				this.welcomed = !1, n(!1), e && this.options.onStatus?.(!1), this.scheduleRetry();
			};
		});
		try {
			await e.open(), e.send(JSON.stringify(zn(this.sessionId)));
		} catch (e) {
			return clearTimeout(t), this.fault(String(e)), this.scheduleRetry(), !1;
		}
		let r = await n;
		return clearTimeout(t), r ? this.options.onStatus?.(!0) : e.close(), r;
	}
	send(e) {
		return !this.welcomed || !this.transport ? !1 : (this.transport.send(JSON.stringify(e)), !0);
	}
	stop() {
		this.stopped = !0, this.transport?.close();
	}
	retryTimer;
	scheduleRetry() {
		this.stopped || this.options.retry === !1 || this.retryTimer || (this.retryTimer = setTimeout(() => {
			this.retryTimer = void 0, this.connect();
		}, Yn));
	}
	decode(e) {
		try {
			return Kn(JSON.parse(e));
		} catch (t) {
			this.fault(t instanceof Rn ? t.message : `not JSON: ${e.slice(0, 80)}`);
			return;
		}
	}
	deliver(e) {
		"sessionId" in e && e.sessionId !== this.sessionId ? this.fault(`frame for session ${e.sessionId} ignored`) : this.options.onFrame(e);
	}
	fault(e) {
		this.options.onFault?.(e);
	}
}, Zn = class {
	stack = [];
	ambient = {};
	get current() {
		return this.stack.find((e) => e.template !== null);
	}
	apply(e) {
		switch (e.type) {
			case "template": {
				let t = this.namespace(e.skillId);
				t.data = e.data, t.template = e.template === "SYSTEM_idle" ? null : e.template, t.entry = e.entry, this.activate(e.skillId);
				break;
			}
			case "session_update":
				this.namespace(e.skillId).data = e.data;
				break;
			case "activated":
				this.namespace(e.skillId), this.activate(e.skillId);
				break;
			case "deactivated":
				this.stack = this.stack.filter((t) => t.skillId !== e.skillId);
				break;
			case "idle":
				this.stack = [];
				break;
			case "snapshot":
				this.stack = e.stack.map((e) => ({
					skillId: e.skillId,
					template: e.template === "SYSTEM_idle" ? null : e.template,
					data: e.data,
					entry: e.entry
				}));
				for (let [t, n] of Object.entries(e.ambient)) t.startsWith("gui.ambient.") && (this.ambient[t] = n);
				break;
			case "status": e.eventName.startsWith("gui.ambient.") && (this.ambient[e.eventName] = e.data);
		}
	}
	namespace(e) {
		let t = this.stack.find((t) => t.skillId === e);
		return t || (t = {
			skillId: e,
			template: null,
			data: {}
		}, this.stack.push(t)), t;
	}
	activate(e) {
		let t = this.stack.findIndex((t) => t.skillId === e), [n] = this.stack.splice(t, 1);
		this.stack.unshift(n);
	}
}, Qn = "gui.player.media.service.", $n = {
	STOPPED: 0,
	PLAYING: 1,
	PAUSED: 2
}, er = {
	LOADING: 2,
	LOADED: 3,
	STALLED: 4,
	BUFFERING: 5,
	END: 7,
	INVALID: 8
}, tr = (e) => {
	try {
		e.play()?.catch(() => {});
	} catch {}
}, nr = class {
	emit;
	el;
	meta = {};
	changed = () => {};
	stopping = !1;
	wanted = !1;
	whenBack(e = 0) {
		if (this.wanted && !this.stopping) {
			if (this.el.isConnected) return tr(this.el);
			e < 120 ? setTimeout(() => this.whenBack(e + 1), 50) : (this.wanted = !1, this.emit(Qn + "sync.status", { state: $n.PAUSED }));
		}
	}
	constructor(e) {
		this.emit = e;
		let t = document.createElement("video");
		t.className = "media", t.playsInline = !0, t.controls = !1, t.addEventListener("click", () => this.toggle()), t.addEventListener("timeupdate", () => this.tick()), t.addEventListener("durationchange", () => this.changed()), t.preload = "auto", this.el = t;
		let n = (t) => e(Qn + "sync.status", { state: t }), r = (t) => e(Qn + "current.media.status", { status: t });
		t.addEventListener("loadstart", () => r(er.LOADING)), t.addEventListener("loadeddata", () => r(er.LOADED)), t.addEventListener("waiting", () => r(er.BUFFERING)), t.addEventListener("stalled", () => r(er.STALLED)), t.addEventListener("playing", () => {
			n($n.PLAYING), this.changed();
		}), t.addEventListener("pause", () => {
			if (!(this.stopping || t.ended)) {
				if (!t.isConnected && this.wanted) return this.whenBack();
				this.wanted = !1, n($n.PAUSED);
			}
		}), t.addEventListener("ended", () => {
			r(er.END), n($n.STOPPED), this.changed();
		}), t.addEventListener("error", () => {
			t.getAttribute("src") && r(er.INVALID);
		});
	}
	get playing() {
		return !!this.el.getAttribute("src") && !this.el.paused && !this.el.ended;
	}
	handle(e, t) {
		if (!e.startsWith("gui.player.media.service.")) return !1;
		let n = this.el;
		switch (e.slice(25)) {
			case "play":
				if (typeof t.track != "string" || !/^(https?|blob|data):/i.test(t.track)) {
					this.emit(Qn + "current.media.status", { status: er.INVALID });
					break;
				}
				this.meta = {}, this.stopping = !1, n.src = t.track, n.loop = t.repeat === !0, this.wanted = !0, tr(n), this.emit(Qn + "get.meta"), this.changed();
				break;
			case "pause":
				this.wanted = !1, n.pause();
				break;
			case "resume":
				this.wanted = !0, tr(n);
				break;
			case "stop":
				this.stopping = !0, this.wanted = !1, n.pause(), n.removeAttribute("src"), n.load(), this.emit(Qn + "sync.status", { state: $n.STOPPED }), this.changed();
				break;
			case "set.meta": this.meta = t, this.changed();
		}
		return !0;
	}
	bar;
	tick() {
		let e = this.bar;
		if (!e || !e.input.isConnected || e.input.dataset.drag) return;
		let t = this.el.currentTime * 1e3;
		e.input.value = String(t), e.input.style.setProperty("--done", `${t / Number(e.input.max) * 100}%`), e.now.textContent = Et(t);
	}
	seekBar() {
		let e = this.el.duration * 1e3;
		if (!Number.isFinite(e) || e <= 0) return !1;
		let t = this.el.currentTime * 1e3, n = document.createElement("span");
		n.className = "time", n.textContent = Et(t);
		let r = document.createElement("input");
		Object.assign(r, {
			type: "range",
			min: "0",
			max: String(e),
			step: "1000",
			value: String(t)
		}), r.setAttribute("aria-label", "Position"), r.style.setProperty("--done", `${t / e * 100}%`);
		let i = (e) => {
			r.dataset.drag = e ? "1" : "";
			let t = r.closest(".page");
			t && (t.dataset.hold = e ? "1" : "");
		};
		r.addEventListener("pointerdown", () => i(!0)), r.addEventListener("pointerup", () => i(!1)), r.addEventListener("pointercancel", () => i(!1)), r.addEventListener("input", () => {
			n.textContent = Et(Number(r.value)), r.style.setProperty("--done", `${Number(r.value) / e * 100}%`);
		}), r.addEventListener("change", () => {
			i(!1), this.el.currentTime = Number(r.value) / 1e3;
		});
		let a = document.createElement("span");
		a.className = "time", a.textContent = Et(e);
		let o = document.createElement("div");
		return o.className = "seek", o.append(n, r, a), this.bar = {
			input: r,
			now: n
		}, o;
	}
	fullscreen() {
		try {
			this.el.requestFullscreen?.()?.catch(() => {});
		} catch {}
	}
	toggle() {
		this.el.paused ? (this.wanted = !0, tr(this.el)) : (this.wanted = !1, this.el.pause());
	}
}, rr = {
	visage: {
		eye: "#F5F5F5",
		eyeDim: "#6D6D6D",
		mouth: "#FFFFFF",
		accent: "#1E9BFF",
		led: "#70656A",
		matrix: "#E1F3FF",
		matrixGlow: "#ADDEFB"
	},
	ember: {
		eye: "#FFB547",
		eyeDim: "#5C3A12",
		mouth: "#FFE2B8",
		accent: "#FF5E1A",
		led: "#C9862E",
		matrix: "#FFD49A",
		matrixGlow: "#FFB25C"
	},
	mint: {
		eye: "#8FF0C8",
		eyeDim: "#2B5446",
		mouth: "#DFFFF0",
		accent: "#B28DFF",
		led: "#4FA884",
		matrix: "#C8FFE6",
		matrixGlow: "#7FE8C0"
	},
	rose: {
		eye: "#FFA8C0",
		eyeDim: "#5E3341",
		mouth: "#FFE0EA",
		accent: "#3FD3C6",
		led: "#B06A80",
		matrix: "#FFD6E3",
		matrixGlow: "#F59AB8"
	},
	ice: {
		eye: "#CDEEFF",
		eyeDim: "#3A5563",
		mouth: "#F0FAFF",
		accent: "#8C7BFF",
		led: "#6E95AA",
		matrix: "#D8F1FF",
		matrixGlow: "#9CD6F5"
	},
	mark1: {
		eye: "#70656A",
		eyeDim: "#2E292B",
		mouth: "#E1F3FF",
		accent: "#ADDEFB",
		led: "#70656A",
		matrix: "#E1F3FF",
		matrixGlow: "#ADDEFB"
	}
}, ir = [
	"eye",
	"eyeDim",
	"mouth",
	"accent",
	"led",
	"matrix",
	"matrixGlow"
], ar = /^#[0-9a-fA-F]{6}$/, or = [
	"lens",
	"block",
	"visor",
	"aperture",
	"mono",
	"oval",
	"pixel",
	"dot",
	"mark1-ring"
], sr = [
	"outline",
	"solid",
	"mark1-matrix",
	"waveform",
	"bars",
	"grille",
	"orb",
	"none"
], cr = [.../* @__PURE__ */ new Set([
	"rest",
	"blink",
	"surprised",
	"waiting",
	"sleepy",
	"happy",
	...Object.keys(Je),
	...Object.keys(pe),
	...Object.keys(tt)
])];
function lr() {
	let e = be();
	return {
		preset: st,
		eyes: [.../* @__PURE__ */ new Set([...or, ...e.eyes])],
		mouth: [.../* @__PURE__ */ new Set([...sr, ...e.mouth])],
		mouthSize: ["regular", "large"],
		colours: Object.keys(rr),
		expression: cr
	};
}
function ur(e, t, n = []) {
	let r = { ...e };
	if (t.pack && typeof t.pack == "object") {
		let e = t.pack;
		e.format === "ovos-face/1" && typeof e.name == "string" && e.layout ? (r.pack = structuredClone(e), r.preset = e.name, delete r.eyes, delete r.mouth, delete r.mouthSize, delete r.colours) : n.push("pack (not an ovos-face/1 data pack)");
	} else typeof t.preset == "string" && t.preset && (delete r.pack, r.preset = t.preset, delete r.eyes, delete r.mouth, delete r.mouthSize, delete r.colours);
	let i = lr();
	for (let e of ["eyes", "mouth"]) {
		let a = t[e];
		a !== void 0 && (a === null || a === "" ? delete r[e] : typeof a == "string" && i[e].includes(a) ? r[e] = a : n.push(`${e} ${JSON.stringify(a)}`));
	}
	t.mouthSize !== void 0 && (t.mouthSize === "regular" || t.mouthSize === "large" ? r.mouthSize = t.mouthSize : n.push(`mouthSize ${JSON.stringify(t.mouthSize)}`));
	let a = t.colours;
	if (a === null) delete r.colours;
	else if (typeof a == "string") rr[a.trim().toLowerCase()] ? r.colours = a.trim().toLowerCase() : n.push(`colours ${JSON.stringify(a)}`);
	else if (a && typeof a == "object") {
		let e = {};
		for (let [t, r] of Object.entries(a)) ir.includes(t) && typeof r == "string" && ar.test(r) ? e[t] = r.toUpperCase() : n.push(`colours.${t} ${JSON.stringify(r)}`);
		r.colours = e;
	}
	return r;
}
async function dr(e, t) {
	let n = (e) => typeof e == "string" ? e : e.style, r = be();
	return r.eyes.includes(n(e.eyes)) && r.mouth.includes(n(e.mouth)) || await dt("robot", t), Ce(e);
}
async function fr(e, t = {}) {
	let n = e.pack ? await dr(e.pack, t) : await dt(e.preset, t);
	if (!e.eyes && !e.mouth && !e.mouthSize && !e.colours) return n;
	let r = be();
	(e.eyes && !r.eyes.includes(e.eyes) || e.mouth && !r.mouth.includes(e.mouth)) && await dt("robot", t);
	let i = structuredClone(n.manifest);
	if (i.name = "custom", e.eyes && (i.eyes = e.eyes), e.mouth && (i.mouth = e.mouth), e.colours && (i.palette = {
		...n.palette,
		...typeof e.colours == "string" ? rr[e.colours] : e.colours
	}), e.mouthSize === "large") for (let e of [i.layout.full, i.layout.compact]) e && (e.mouth = {
		...e.mouth,
		w: e.mouth.w * 1.4
	});
	return Ce(i, n.baseUrl);
}
// src/display.ts
var pr = /* @__PURE__ */ new Set(["ovos-skill-hygge.emkay-voice", "ovos-skill-photo-frame.emkay-voice"]), mr = 4e3, hr = [
	"bg",
	"card",
	"ink",
	"muted",
	"line",
	"accent",
	"ok",
	"warn",
	"bad"
];
function gr(e, t) {
	for (let t of hr) e.style.removeProperty(`--${t}`);
	if (delete e.dataset.brand, t) {
		for (let [n, r] of Object.entries(t.colors_dark ?? {})) hr.includes(n) && /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla)\(\s*[0-9.%\s,/]+\))$/i.test(r) && e.style.setProperty(`--${n}`, r);
		t.name && (e.dataset.brand = t.name);
	}
}
function _r(e, t) {
	let c = Y("canvas", { "aria-hidden": "true" }), l = Y("button", {
		class: "face",
		"aria-label": "Talk",
		onclick: () => t.onTalk?.()
	}, c), d = Y("div", {
		class: "page-area",
		"aria-live": "polite"
	}), f = Y("p", {
		class: "caption-line",
		"aria-live": "polite"
	}), p = Y("span", {
		class: "link",
		role: "status",
		"aria-label": "Not connected"
	}), m = Y("div", {
		class: "ask-over",
		"aria-live": "assertive"
	}), h = Y("div", { class: "gui1-display resting" }, d, m, l, f, p);
	e.append(h);
	let g = new Pn(h), _ = null, v = !1, y = !1, b, x = () => {
		v && (v = !1, clearTimeout(b), y && setTimeout(() => {
			y = !1, W();
		}, 0));
	};
	d.addEventListener("pointerdown", (e) => {
		_ = {
			x: e.clientX,
			y: e.clientY,
			t: e.timeStamp,
			target: e.target
		}, v = !0, clearTimeout(b), b = setTimeout(x, 1500);
	}), d.addEventListener("pointercancel", x), d.addEventListener("pointerup", (e) => {
		let n = _;
		if (_ = null, setTimeout(x, 0), !n) return;
		let r = e.clientX - n.x, i = e.clientY - n.y, a = e.timeStamp - n.t;
		if (Math.abs(r) > 60 && Math.abs(i) < 40 && a < 700) {
			let e = H ? void 0 : N.current, n = e?.entry?.count ?? 1, i = (e?.entry?.index ?? 0) + (r < 0 ? 1 : -1);
			if (n > 1 && i >= 0 && i < n) return;
			H ? Ee() : t.onBack?.();
		} else Math.hypot(r, i) > 12 || a > 500 || n.target instanceof Element && n.target.closest("button, a, input, select, textarea, label, iframe, [role=button], [tabindex]") || H || t.onTalk?.();
	});
	let S = t.fullscreen !== !1, C = (e) => {
		[...d.querySelectorAll("iframe")].find((t) => t.contentWindow === e.source) && e.data?.type === "mycroft.mic.listen" && (h.classList.contains("fullscreen") && T(), t.onTalk?.());
	};
	window.addEventListener("message", C);
	let w, T = () => {
		h.classList.add("peek"), clearTimeout(w), w = setTimeout(() => h.classList.remove("peek"), mr);
	};
	h.addEventListener("pointerdown", () => {
		h.classList.contains("fullscreen") && T();
	}, !0);
	let E = /* @__PURE__ */ new Set(), D = (e) => {
		E.has(e) || (E.add(e), t.onFault?.(e));
	}, O = new it(), k = t.face ?? "emkay", A = new at(c, O, ct(k) ?? ct("visage"));
	A.forceStill = t.motion === "cut";
	let j = t.faceSpec ?? { preset: k }, te = async (e) => {
		A.face = await fr(e, { trustedOrigins: t.trustedOrigins }), j = e, h.dataset.face = e.preset, h.dataset.custom = String(A.face.manifest.name === "custom"), A.sync(), A.draw();
	}, M = (e) => te({ preset: e });
	(t.faceSpec || !ct(k)) && te(j).catch((e) => D(`face ${j.preset}: ${e.message}`)), h.dataset.face = A.face.manifest.name;
	let N = new Zn(), P = { matches: !1 };
	typeof ResizeObserver == "function" && new ResizeObserver(() => {
		let e = h.clientWidth, t = h.clientHeight, n = e >= 720 && t > 0 && e / t >= 4 / 3;
		n !== P.matches && (P.matches = n, W());
	}).observe(h);
	let F = "", I, L = new jn(t.speech ?? "long", () => {
		F = "\0", W();
	}), ne = /* @__PURE__ */ new Set(), re = (e, n) => {
		let r = `${e}/${n}`;
		return !t.pageSource || ne.has(r) || n === "SYSTEM_page" ? !1 : (ne.add(r), t.pageSource(e, n).then((e) => {
			e && jt(r, on(rn(e)));
		}).catch((e) => D(`${r}: its page could not be used (${e.message})`)).finally(() => {
			F = "\0", W();
		}), !0);
	}, R = new nr((e, t = {}) => Le({
		type: "bus",
		msg_type: e,
		data: t
	}));
	R.changed = () => {
		F = "\0", W();
	};
	let ie = (e) => typeof e == "string" ? e : "";
	jt("ovos.common_play/OVOSVideoPlayer", (e, t) => {
		let n = ie(R.meta.title) || ie(e.title), r = ie(R.meta.artist) || ie(e.artist), i = (e, t, n, r) => Y("button", {
			class: n,
			"aria-label": e,
			title: e,
			onclick: r
		}, t);
		return Q("player video", Y("div", { class: "now" }, R.el, Y("div", { class: "what" }, Y("h1", {}, n || "Video"), r && Y("p", {}, r))), R.seekBar(), Y("div", { class: "transport" }, i("Previous", "⏮", "flat", () => t.send("previous")), i(R.playing ? "Pause" : "Play", R.playing ? "❚❚" : "▶", "round", () => R.toggle()), i("Next", "⏭", "flat", () => t.send("next")), i("Full screen", "⛶", "flat", () => R.fullscreen())));
	});
	for (let e of ["play", "pause"]) R.el.addEventListener(e, () => R.changed());
	let ae = () => ({
		...j,
		preset: j.preset,
		available: lr()
	}), oe = (e) => {
		let t = ae();
		for (let e of ["ovos", "visage"]) Le({
			type: "bus",
			msg_type: `${e}.face.state`,
			data: t
		});
		e && Le({
			type: "bus",
			msg_type: `${e}.response`,
			data: t
		});
	}, se = (e, n) => {
		let r = /^(ovos|visage)\.face\.(set|get|picker)$/.exec(e);
		if (!r) return !1;
		if (r[2] === "picker") t.onFacePicker ? t.onFacePicker() : D("face picker: this display has none");
		else if (r[2] === "get") oe(e);
		else {
			let r = [], i = ur(j, n, r);
			r.length && D(`${e}: not used: ${r.join(", ")}`), te(i).then(() => {
				t.onFaceChange?.(i), oe(e);
			}).catch((t) => {
				D(`${e}: ${t.message}`), oe(e);
			});
		}
		return !0;
	}, ce = {
		get: () => {
			let e = a();
			return {
				...n,
				...e,
				face: j.preset,
				faces: lr().preset.map((e) => ({
					value: e,
					label: s(e)
				}))
			};
		},
		async set(e) {
			o({
				...ce.get(),
				...e
			}), e.face && await M(e.face).catch((t) => D(`face ${e.face}: ${t.message}`)), "speech" in e && (L.mode = e.speech ? "always" : "off", e.speech || L.close()), "savers" in e && (S = !!e.savers, W()), pe();
		}
	}, le = t.screen ?? ce, ue = (e, t) => {
		if (!e.startsWith("ovos.screen.settings.")) return !1;
		let n = e.slice(21), i = () => Le({
			type: "bus",
			msg_type: `${e}.response`,
			data: le.get()
		});
		if (n === "get") i();
		else if (n === "set") {
			let n = r(t, le.get().faces.map((e) => e.value));
			Promise.resolve(Object.keys(n).length ? le.set(n) : void 0).catch((t) => D(`${e}: ${t.message}`)).then(i);
		} else return !1;
		return !0;
	}, de = Date.now(), fe = !1, pe = () => {
		if (t.screen) return;
		let e = ce.get(), n = e.sleep && i(/* @__PURE__ */ new Date(), e.sleep_from, e.sleep_to) && Date.now() - de >= 6e5 && !h.classList.contains("content");
		n !== fe && (fe = n, ze({
			type: "status",
			eventName: "ovos.face.dark",
			data: { dark: n },
			sessionId: ""
		}));
	}, me = () => {
		de = Date.now(), fe && pe();
	};
	if (!t.screen) {
		let e = a();
		typeof e.speech == "boolean" && t.speech === void 0 && (L.mode = e.speech ? "always" : "off"), typeof e.savers == "boolean" && t.fullscreen === void 0 && (S = e.savers);
		for (let e of ["pointerdown", "keydown"]) h.addEventListener(e, me, { passive: !0 });
		setInterval(pe, 3e4);
	}
	let he = (e, t) => Le(Vn(e, t)), ge = (e, t, n) => Y("nav", {
		class: "pager",
		"aria-label": "Pages"
	}, Y("button", {
		class: "turn",
		"aria-label": "Previous page",
		disabled: t === 0,
		onclick: () => he(e, t - 1)
	}, "‹"), ...Array.from({ length: n }, (r, i) => Y("button", {
		class: i === t ? "dot on" : "dot",
		"aria-label": `Page ${i + 1} of ${n}`,
		"aria-current": i === t && "page",
		onclick: () => he(e, i)
	})), Y("button", {
		class: "turn",
		"aria-label": "Next page",
		disabled: t === n - 1,
		onclick: () => he(e, t + 1)
	}, "›")), _e = null;
	d.addEventListener("pointerdown", (e) => {
		_e = e.target.closest("input, textarea, select, iframe, .queue, [data-noswipe]") ? null : [e.clientX, e.clientY];
	}), d.addEventListener("pointerup", (e) => {
		let t = N.current;
		if (!_e || !t?.entry || t.entry.count < 2) return;
		let n = e.clientX - _e[0], r = e.clientY - _e[1];
		if (_e = null, Math.abs(n) < 60 || Math.abs(r) > Math.abs(n) * .6) return;
		let i = t.entry.index + (n < 0 ? 1 : -1);
		i >= 0 && i < t.entry.count && he(t.skillId, i);
	});
	let ve = "", ye = !1, z, be = () => d.firstElementChild?.dataset?.bubbles !== void 0, B = {
		text: "",
		said: -1e400,
		speaking: !1,
		ended: -1e400
	}, V = () => {
		let e = performance.now();
		B.text && !m.childElementCount && (B.speaking || e - B.said < 4e3 || e - B.ended < 8e3) && (ve = B.text, ye = !0, Ce(), !B.speaking && Number.isFinite(B.ended) && (clearTimeout(z), z = setTimeout(Se, Math.max(1e3, Dn - (e - B.ended)))));
	}, xe = (e) => e.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), Se = () => {
		ve = "", clearTimeout(z), m.childElementCount && (m.replaceChildren(), m.classList.remove("on"));
	}, Ce = () => {
		let e = d.firstElementChild, t = ve;
		if (clearTimeout(z), !t || !e || e === L.el || L.mode === "off") return;
		let n = [
			e.textContent ?? "",
			...[...e.querySelectorAll("[data-says]")].map((e) => e.dataset.says ?? ""),
			e.dataset?.says ?? ""
		];
		if (xe(n.join(" ")).includes(xe(t))) return;
		let r = Y("div", {
			class: "bubble",
			role: "status",
			onclick: () => Se()
		}, Y("p", { class: t.length <= 70 ? "line q short" : "line q" }, t));
		m.replaceChildren(r), m.classList.add("on"), z = setTimeout(Se, 45e3);
	};
	m.addEventListener("pointerdown", (e) => e.stopPropagation());
	let H = null, we = 0, Te = -1e400, Ee = () => {
		if (!H) return;
		let e = H;
		H = null, W(), e.onClose?.();
	}, De = (e, t = {}) => {
		let n = Y("button", {
			class: "host-x",
			"aria-label": t.closeLabel ?? "Close",
			onclick: () => Ee()
		}, "×"), r = t.onBack ? Y("button", {
			class: "host-back",
			"aria-label": t.backLabel ?? "Back",
			onclick: () => t.onBack()
		}, "‹") : null, i = Y("section", {
			class: "page host-page",
			"data-noswipe": ""
		}, Y("div", { class: "host-head" }, ...r ? [r] : [], t.title ? Y("h1", {}, t.title) : Y("span"), n), e);
		i.addEventListener("pointerdown", () => Te = performance.now(), { capture: !0 });
		let a = H;
		return H = {
			id: t.id ?? "host",
			el: i,
			onClose: t.onClose,
			n: ++we
		}, W(), a && a.onClose && a.id !== H.id && a.onClose(), Ee;
	}, U = {
		id: "",
		skill: "",
		index: 0
	}, Oe = 0, ke, W = () => {
		let e = d.firstElementChild, t = !1, n = N.current, r = !H && n && n.template && !Cn.has(n.template), i = H ? `host|${H.id}|${H.n}` : (n ? `${n.skillId}|${n.template}|${n.entry?.index ?? 0}/${n.entry?.count ?? 1}|${JSON.stringify(n.data)}` : "") + (L.open ? "|speech" : ""), a = d.querySelector(".page[data-hold=\"1\"]");
		i !== F && a && (a.addEventListener("pointerup", () => W(), { once: !0 }), a.addEventListener("change", () => W(), { once: !0 }));
		let o = n && r ? `${n.skillId}|${n.template}|${n.entry?.index ?? 0}` : "", s = i !== F && !!o && e !== null && e !== L.el && o === `${U.id}|${U.index}`;
		if (i !== F && !a && v) {
			y = !0;
			return;
		}
		if (s && !a && performance.now() - Oe < 50) {
			clearTimeout(ke), ke = setTimeout(W, 50);
			return;
		}
		if (i !== F && !a) {
			if (F = i, clearTimeout(ke), Oe = performance.now(), r && re(n.skillId, n.template)) return;
			let a = H ? H.el : r && wn(n.template, n.data, {
				send: (e, t = {}) => Le(Bn(n.skillId, e, t)),
				fault: (e) => D(`${n.template}: ${e}`)
			}, n.skillId);
			r && !a && D(`${n.template}: not a template this display renders; declined`), a && L.close(), a && !H && n?.entry && n.entry.count > 1 && a.append(ge(n.skillId, n.entry.index, n.entry.count));
			let o = H ? `host|${H.id}` : n && a ? `${n.skillId}|${n.template}` : "", c = n?.entry?.index ?? 0, l = a && n && e && n.skillId === U.skill && (n.entry?.count ?? 1) > 1 && c !== U.index;
			l && a.classList.add(c > U.index ? "turn-next" : "turn-prev"), t = !!a && s && !l, o === U.id && a || Se(), U = {
				id: o,
				skill: n?.skillId ?? "",
				index: c
			};
			let u = a ? [a] : L.open ? [L.el] : [];
			!u.length && d.childElementCount && !d.querySelector("iframe") && Ne() && Ae();
			let f = t && e instanceof HTMLElement ? e.scrollTop : 0;
			d.replaceChildren(...u), f && a && (a.scrollTop = f), a && a.dataset.ask && !t ? (ve = a.dataset.ask, ye = !1, Ce()) : a && a.dataset.bubbles !== void 0 && !t && V(), n?.template === "SYSTEM_face" && (O.sleeping = !!n.data.sleeping);
		}
		let c = d.childElementCount > 0, u = l.getBoundingClientRect(), f = h.classList.contains("content"), p = c && !H && !!n && S && (n.data.fullscreen === !0 || pr.has(n.skillId));
		h.classList.toggle("fullscreen", p), p || h.classList.remove("peek"), h.classList.toggle("content", c), h.classList.toggle("speaking-page", c && d.firstElementChild === L.el), h.classList.toggle("resting", !c), c !== f && !p && Ne() ? Fe(u, c) : Pe && c === f ? A.sync() : (je(c && !P.matches), A.sync(), A.draw()), c && d.firstElementChild !== e && !t && !p && Ne() && d.animate([{
			opacity: 0,
			transform: "translateY(14px)"
		}, {
			opacity: 1,
			transform: "none"
		}], {
			duration: 320,
			delay: f ? 0 : 140,
			easing: "cubic-bezier(.2,.8,.2,1)",
			fill: "backwards"
		});
	}, Ae = () => {
		let e = d.cloneNode(!0), t = getComputedStyle(d);
		e.classList.add("leaving"), e.removeAttribute("aria-live"), Object.assign(e.style, {
			display: "block",
			left: t.left,
			right: t.right,
			top: t.top,
			bottom: t.bottom,
			pointerEvents: "none"
		}), d.after(e);
		let n = e.animate([{ opacity: 1 }, {
			opacity: 0,
			transform: "translateY(10px)"
		}], {
			duration: 240,
			easing: "ease-in"
		});
		n.onfinish = n.oncancel = () => e.remove();
	}, je = (e) => {
		A.compact = e, h.dataset.badge = String(e);
	}, Me = matchMedia("(prefers-reduced-motion: reduce)"), Ne = () => !A.forceStill && !Me.matches && typeof l.animate == "function", Pe = null, Fe = (e, t) => {
		Pe?.cancel();
		let n = l.getBoundingClientRect(), r = (e) => Math.min(e.width, e.height), i = (e) => [e.left + e.width / 2, e.top + e.height / 2];
		if (!e.width || !n.width) {
			je(t && !P.matches), A.sync(), A.draw();
			return;
		}
		let [a, o] = i(e), [s, c] = i(n), u = "cubic-bezier(.3,.7,.2,1)";
		if (t) {
			l.classList.add("holding");
			let e = l.getBoundingClientRect(), [t, a] = i(e), o = r(n) / r(e), d = l.animate([{ transform: "none" }, { transform: `translate(${s - t}px, ${c - a}px) scale(${o})` }], {
				duration: 420,
				easing: u
			});
			Pe = d, d.onfinish = d.oncancel = () => {
				Pe === d && (l.classList.remove("holding"), je(h.classList.contains("content") && !P.matches), A.sync(), A.draw(), Pe = null);
			};
		} else {
			l.classList.remove("holding"), je(!1), A.sync(), A.draw();
			let t = r(e) / r(n), i = l.animate([{ transform: `translate(${a - s}px, ${o - c}px) scale(${t})` }, { transform: "none" }], {
				duration: 420,
				easing: u
			});
			Pe = i, i.onfinish = i.oncancel = () => {
				Pe === i && (Pe = null);
			};
		}
	}, Ie = new ee(O, () => {
		h.dataset.mode = O.mode, A.sync();
	}), Le = (e) => {
		Be.send(e) ? t.onSent?.(e) : D("not connected; the answer was not sent");
	}, Re = /* @__PURE__ */ new Set(), ze = (e) => {
		if (N.apply(e), e.type === "status") for (let t of Re) try {
			t(e.eventName, e.data);
		} catch (e) {
			console.warn("[gui-web] a bus listener failed", e);
		}
		if (H && e.type === "template" && performance.now() - Te < 15e3 && Ee(), e.type === "status") {
			if (R.handle(e.eventName, e.data) || se(e.eventName, e.data) || ue(e.eventName, e.data)) return;
			/^(recognizer_loop:|speak$|ovos\.utterance|mycroft\.audio\.|ovos\.common_play\.)/.test(e.eventName) && me(), Ie.handle(e.eventName, e.data);
			let n = u(e.eventName), r = n === "thinkEnd" && e.eventName.endsWith("speak") && typeof e.data.utterance == "string";
			if (r ? L.said(e.data.utterance) : n === "speakStart" ? L.started() : n === "visemes" ? L.timing(e.data.visemes) : n === "speakEnd" ? L.ended() : (n === "listenStart" || n === "thinkStart" || n === "stopped") && L.close(), r ? B = {
				text: e.data.utterance.trim(),
				said: performance.now(),
				speaking: !1,
				ended: -1e400
			} : n === "speakStart" ? B.speaking = !0 : n === "speakEnd" ? B = {
				...B,
				speaking: !1,
				ended: performance.now()
			} : (n === "listenStart" || n === "thinkStart" || n === "stopped") && (B = {
				...B,
				text: ""
			}), r && m.childElementCount > 0 && xe(ve) === xe(e.data.utterance)) ye &&= e.data.expect_response !== !0;
			else if (r) {
				Se();
				let t = e.data.expect_response === !0;
				(t || be()) && (ve = e.data.utterance.trim(), ye = !t, z = setTimeout(Ce, 1500));
			} else n === "speakStart" && ve && !m.childElementCount ? Ce() : n === "speakEnd" && ye && m.childElementCount ? (clearTimeout(z), z = setTimeout(Se, Dn)) : (n === "thinkStart" || n === "stopped") && Se();
			t.captions !== !1 && e.eventName === "ovos.utterance.speak" && typeof e.data.utterance == "string" && (f.textContent = e.data.utterance, clearTimeout(I), I = setTimeout(() => f.textContent = "", 6e3));
			return;
		}
		W();
		let n = N.current;
		e.type === "template" && n?.entry && (d.onpointerdown = () => Le(Vn(n.skillId, n.entry.index)));
	}, Be = new Xn(t.transport, {
		sessionId: t.sessionId,
		onFrame: ze,
		onFault: D,
		onStatus: (e) => {
			p.classList.toggle("up", e), p.setAttribute("aria-label", e ? "Connected" : "Not connected");
		}
	});
	return Be.connect(), W(), {
		client: Be,
		state: N,
		face: O,
		setFace: M,
		setFaceSpec: te,
		get faceSpec() {
			return j;
		},
		shell: g,
		onBus(e) {
			return Re.add(e), () => void Re.delete(e);
		},
		sendBus: (e, n = {}) => {
			let r = {
				type: "bus",
				msg_type: e,
				data: n
			}, i = Be.send(r);
			return i && t.onSent?.(r), i;
		},
		brand(e) {
			gr(h, e);
		},
		setMotion: (e) => {
			A.forceStill = e === "cut", A.sync();
		},
		setSpeech: (e) => {
			L.mode = e, e === "off" && L.close();
		},
		setFullscreen: (e) => {
			S = e, W();
		},
		showPage: De,
		closePage: Ee,
		get hostPage() {
			return H?.id ?? null;
		},
		stop: () => {
			Be.stop(), g.stop(), window.removeEventListener("message", C), h.remove();
		}
	};
}
// src/gui1/legacy.ts
var vr = "mycroft.system.active_skills", yr = /^((ovos|visage)\.face\.(set|get|picker)|ovos\.screen\.settings\.(get|set))$/, br = /^((ovos|visage)\.face\.(state|set\.response|get\.response)|ovos\.screen\.settings\.(get|set)\.response)$/, xr = "page_gained_focus", Sr = /^(ovos\.intent\.matched|question:action|ovos\.skills\.fallback\..+\.(start|response)|ovos\.local_only\.(changed|status\.response)|ovos\.gui-web\.where)$/, Cr = /^ovos\.local_only\.status$/, wr = {
	SYSTEM_TextFrame: "SYSTEM_text",
	SYSTEM_ImageFrame: "SYSTEM_image",
	SYSTEM_AnimatedImageFrame: "SYSTEM_animated_image",
	SYSTEM_HtmlFrame: "SYSTEM_html",
	SYSTEM_UrlFrame: "SYSTEM_url",
	SYSTEM_Status: "SYSTEM_status",
	SYSTEM_Loading: "SYSTEM_loading",
	SYSTEM_Face: "SYSTEM_face",
	SYSTEM_InputBox: "SYSTEM_input"
};
function Tr(e) {
	let t = e.split("/").pop().replace(/\.qml$/i, "");
	return wr[t] ?? t;
}
var Er = class {
	active = [];
	namespaces = {};
	lastInsert = null;
	ns(e) {
		return this.namespaces[e] ??= {
			data: {},
			pages: [],
			focus: 0
		};
	}
	apply(e) {
		let t = e.namespace, n = e.position | 0, r = (e.items_number ?? 1) | 0;
		switch (e.type) {
			case "mycroft.session.set":
				Object.assign(this.ns(t).data, e.data);
				break;
			case "mycroft.session.delete":
				delete this.ns(t).data[e.property];
				break;
			case "mycroft.session.list.insert":
				if (t === vr) {
					let t = (e.data ?? []).map((e) => e.skill_id);
					this.active.splice(n, 0, ...t), this.lastInsert = t.length ? t[t.length - 1] : null;
				} else (this.ns(t).data[e.property] ??= []).splice(n, 0, ...e.values ?? []);
				break;
			case "mycroft.session.list.update": {
				let r = this.ns(t).data[e.property], i = e.values ?? [];
				r?.splice(n, i.length, ...i);
				break;
			}
			case "mycroft.session.list.move": {
				let n = t === vr ? this.active : this.ns(t).data[e.property];
				n?.splice(e.to, 0, ...n.splice(e.from, r));
				break;
			}
			case "mycroft.session.list.remove":
				if (t === vr) for (let e of this.active.splice(n, r)) this.ns(e).pages = [], this.ns(e).focus = 0;
				else this.ns(t).data[e.property]?.splice(n, r);
				break;
			case "mycroft.gui.list.insert": {
				let r = this.ns(t), i = this.active.indexOf(t);
				!r.pages.length && i > 0 && t !== this.lastInsert && this.active.unshift(...this.active.splice(i, 1)), r.pages.splice(n, 0, ...(e.data ?? []).map((e) => String(e.page ?? e.url)));
				break;
			}
			case "mycroft.gui.list.move": {
				let n = this.ns(t).pages;
				n.splice(e.to, 0, ...n.splice(e.from, r));
				break;
			}
			case "mycroft.gui.list.remove": {
				let e = this.ns(t);
				e.pages.splice(n, r), e.focus = Math.min(e.focus, Math.max(0, e.pages.length - 1));
				break;
			}
			case "mycroft.events.triggered": t !== "system" && e.event_name === xr && (this.ns(t).focus = Number(e.data?.number ?? 0) | 0);
		}
	}
	shown() {
		return this.active.filter((e) => this.ns(e).pages.length).map((e) => {
			let t = this.ns(e), n = Math.min(t.focus, t.pages.length - 1);
			return {
				skillId: e,
				template: Tr(t.pages[n]),
				data: t.data,
				index: n,
				count: t.pages.length
			};
		});
	}
}, Dr = (e, t) => JSON.stringify(e) === JSON.stringify(t), Or = class {
	gui;
	core;
	options;
	onMessage = () => {};
	onClose = () => {};
	state = new Er();
	last = [];
	welcomed = !1;
	session;
	constructor(e, t, n = {}) {
		this.gui = e, this.core = t, this.options = n, this.session = n.sessionId ?? "default";
	}
	async open() {
		this.gui.onMessage = (e) => this.fromGui(e), this.gui.onClose = () => this.onClose(), await this.gui.open(), this.core && (this.core.onMessage = (e) => this.fromCore(e), this.core.onClose = () => {}, await this.core.open());
	}
	send(e) {
		let t = JSON.parse(e);
		if (t.type === "hello") this.emit({
			type: "welcome",
			protocol: Fn,
			version: 1,
			session_id: this.session,
			server: "ovos-gui-web legacy bridge"
		}), this.welcomed = !0, this.emit({
			type: "snapshot",
			session_id: this.session,
			stack: this.stack(this.state.shown())
		}), this.last = this.state.shown().map((e) => ({
			...e,
			data: structuredClone(e.data)
		})), this.options.hello && (this.state = new Er(), this.gui.send(JSON.stringify(this.options.hello)));
		else if (t.type === "interaction") this.event(String(t.namespace), String(t.event), t.data ?? {});
		else if (t.type === "bus" && (String(t.msg_type).startsWith("gui.player.media.service.") || br.test(String(t.msg_type)) || Cr.test(String(t.msg_type)) || this.options.sends?.includes(String(t.msg_type)))) this.core?.send(JSON.stringify({
			type: t.msg_type,
			data: t.data ?? {},
			context: { source: "ovos-gui-web" }
		}));
		else if (t.type === "focus") {
			this.event(String(t.namespace), xr, {
				number: t.page_number,
				skillId: t.namespace
			});
			let e = this.state.ns(String(t.namespace)), n = Number(t.page_number) | 0;
			n !== e.focus && n >= 0 && n < e.pages.length && (e.focus = n, this.diff());
		}
	}
	close() {
		this.gui.close(), this.core?.close();
	}
	event(e, t, n) {
		this.gui.send(JSON.stringify({
			type: "mycroft.events.triggered",
			namespace: t.startsWith("system.") ? "system" : e,
			event_name: t,
			parameters: n
		}));
	}
	emit(e) {
		this.onMessage(JSON.stringify(e));
	}
	stack(e) {
		return e.map((e) => ({
			skill_id: e.skillId,
			template: e.template,
			data: e.data,
			index: e.index,
			page_count: e.count
		}));
	}
	fromGui(e) {
		let t;
		try {
			t = JSON.parse(e);
		} catch {
			return;
		}
		if (this.state.apply(t), !this.welcomed) return;
		let n = this.options.settleMs ?? 30;
		if (!n) return this.diff();
		this.pending ||= setTimeout(() => {
			this.pending = void 0, this.diff();
		}, n);
	}
	pending;
	diff() {
		let e = this.state.shown(), t = this.last, n = this.session;
		for (let r of t) e.some((e) => e.skillId === r.skillId) || this.emit({
			type: "deactivated",
			skill_id: r.skillId,
			session_id: n
		});
		for (let r of [...e].reverse()) {
			let e = t.find((e) => e.skillId === r.skillId);
			!e || e.template !== r.template || e.index !== r.index || e.count !== r.count ? this.emit({
				type: "template",
				skill_id: r.skillId,
				template: r.template,
				data: r.data,
				session_id: n,
				index: r.index,
				page_count: r.count
			}) : Dr(e.data, r.data) || this.emit({
				type: "session_update",
				skill_id: r.skillId,
				data: r.data,
				session_id: n
			});
		}
		e.length && (!t.length || t[0].skillId !== e[0].skillId) && this.emit({
			type: "activated",
			skill_id: e[0].skillId,
			session_id: n
		}), !e.length && t.length && this.emit({
			type: "idle",
			session_id: n
		}), this.last = e.map((e) => ({
			...e,
			data: structuredClone(e.data)
		}));
	}
	fromCore(e) {
		if (!this.welcomed) return;
		let t;
		try {
			t = JSON.parse(e);
		} catch {
			return;
		}
		let n = String(t.type ?? "");
		(u(n) || n.startsWith("gui.ambient.") || n.startsWith("gui.player.media.service.") || yr.test(n) || Sr.test(n)) && this.emit({
			type: "status",
			event_name: n,
			data: t.data ?? {},
			session_id: this.session
		});
	}
}, kr = class {
	url;
	ws;
	onMessage = () => {};
	onClose = () => {};
	constructor(e) {
		this.url = e;
	}
	open() {
		return new Promise((e, t) => {
			let n = new WebSocket(this.url);
			this.ws = n, n.onopen = () => e(), n.onerror = () => t(/* @__PURE__ */ Error(`could not open ${this.url}`)), n.onmessage = (e) => this.onMessage(String(e.data)), n.onclose = () => this.onClose();
		});
	}
	send(e) {
		this.ws?.send(e);
	}
	close() {
		this.ws?.close();
	}
};
function Ar(e, t = {}) {
	let n = `ovos-gui-web-${Math.random().toString(36).slice(2, 8)}`, r = new kr(e), i = {
		gui_id: n,
		framework: "qt5"
	}, a, o = new Promise((e) => a = e), s = {
		onMessage: () => {},
		onClose: () => {},
		async open() {
			let e = new kr(await o);
			e.onMessage = (e) => s.onMessage(e), e.onClose = () => s.onClose(), await e.open(), s.send = (t) => e.send(t), s.close = () => e.close(), e.send(JSON.stringify({
				type: "mycroft.gui.connected",
				...i
			}));
		},
		send: () => {},
		close: () => {}
	}, c = new Or(s, r, t), l = c.open.bind(c);
	return c.open = async () => {
		let t = (t) => {
			let r = JSON.parse(t);
			if (r.type === "mycroft.gui.port" && r.data?.gui_id === n) {
				let t = new URL(e);
				a(`${t.protocol}//${t.hostname}:${r.data.port}/gui`);
			}
		};
		r.onMessage = t, await r.open(), r.send(JSON.stringify({
			type: "mycroft.gui.connected",
			data: i,
			context: {}
		}));
		let o = r.open.bind(r);
		r.open = async () => {}, await l(), r.open = o;
		let s = r.onMessage;
		r.onMessage = (e) => {
			t(e), s(e);
		};
	}, c;
}
var jr = class extends Error {
	status;
	constructor(e, t) {
		super(t), this.status = e;
	}
	get locked() {
		return this.status === 401 || this.status === 403;
	}
};
function Mr(e, t = {}) {
	let n = e.endsWith("/") ? e : `${e}/`, r = t.fetch ?? ((e, t) => fetch(e, t)), i = (e) => n + e.replace(/^\//, ""), a = (e) => {
		let n = {}, r = t.token?.();
		return r && (n.Authorization = `Bearer ${r}`), e && (n["Content-Type"] = "application/json"), n;
	}, o = async (e) => {
		let t = null;
		try {
			t = await e.json();
		} catch {}
		if (!e.ok) {
			let n = t?.detail;
			throw new jr(e.status, typeof n == "string" ? n : e.statusText || String(e.status));
		}
		return t;
	}, s = (e, t) => r(i(`api/${e}`), t === void 0 ? { headers: a(!1) } : {
		method: "POST",
		headers: a(!0),
		body: JSON.stringify(t)
	}).then(o), c = (e) => String(e ?? "").toLowerCase().replace(/[-_.]+/g, "-"), l = (e, t) => i(`api/cp/${encodeURIComponent(e)}${t}`), u = null, d = 0, f = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Map();
	return {
		url: i,
		installer: {
			async installed(e) {
				try {
					let t = ((await s(`plugins/search?q=${encodeURIComponent(e)}`))?.results ?? []).find((t) => c(t.name) === c(e));
					return t ? !!t.installed : !1;
				} catch {
					return null;
				}
			},
			check: (e) => s("plugins/check", { package: e }).catch(() => ({ checked: !1 })),
			install: (e) => s("plugins/install", { package: e }),
			job: (e, t) => s(`plugins/jobs/${encodeURIComponent(e)}?since=${t}`)
		},
		page: (e, t) => r(l(e, `/page?lang=${encodeURIComponent(t)}`), { headers: a(!1) }).then(o),
		post: (e, t, n) => r(l(e, t), {
			method: "POST",
			headers: a(!0),
			body: JSON.stringify(n ?? {})
		}).then(o),
		get: (e, t) => r(l(e, t), { headers: a(!1) }).then(o),
		upload: (e, t) => r(l(e, "/upload"), {
			method: "POST",
			headers: a(!1),
			body: t
		}).then(o),
		async download(e, t, n, i) {
			let s = await r(l(e, `${i ? "/download-locked" : "/download"}?ref=${encodeURIComponent(t)}&key=${encodeURIComponent(n)}`), { headers: a(!1) });
			s.ok || await o(s);
			let c = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(s.headers.get("content-disposition") ?? "")?.[1];
			return {
				blob: await s.blob(),
				name: c ? decodeURIComponent(c) : "download"
			};
		},
		nav() {
			return u && Date.now() - d > 15e3 && (u = null), u || (d = Date.now()), u ??= r(i("api/nav"), { headers: a(!1) }).then((e) => e.ok ? e.json() : Promise.reject(Error(String(e.status)))).catch(async () => {
				let e = await (await r(i(""), { headers: a(!1) })).text(), t = /<script[^>]*id="ovos-nav"[^>]*>([\s\S]*?)<\/script>/.exec(e);
				if (!t) throw new jr(404, "the panel has no menu");
				return JSON.parse(t[1]);
			}), u.catch(() => u = null), u;
		},
		guide() {
			return r(i("api/setup/guide"), { headers: a(!1) }).then(async (e) => {
				if (!e.ok) throw new jr(e.status, "the panel has no setup guide");
				return await e.json();
			});
		},
		branding() {
			return r(i("static/branding.json")).then((e) => e.ok ? e.json() : null).catch(() => null);
		},
		strings(e) {
			let t = e.toLowerCase().split(/[-_]/)[0] || "en", n = f.get(t);
			return n || (n = r(i(`static/i18n/${t}.json`), { headers: a(!1) }).then((e) => e.ok ? e.json() : {}).catch(() => ({})), f.set(t, n)), n;
		},
		asset(e) {
			if (!t.token?.()) return Promise.resolve(null);
			let n = e.replace(/^\//, ""), o = p.get(n);
			return o || (o = r(i(n), { headers: a(!1) }).then(async (e) => e.ok ? URL.createObjectURL(await e.blob()) : null).catch(() => null), p.set(n, o)), o;
		}
	};
}
// src/panel/install.ts
var Nr = {
	title: "Install",
	close: "Close",
	where: "Where should it go?",
	install: "Install",
	notNow: "Not now",
	installed: "It is already installed here.",
	checking: "Checking what it would change …",
	downgrades: "Installing it would change these to older versions, which can stop other things from working:",
	anyway: "Install anyway",
	wouldFail: "It looks like it would not install here. Try anyway?",
	cancel: "Cancel",
	running: "Installing {name} …",
	done: "{name} is installed.",
	say: "Try saying:",
	failed: "{name} could not be installed.",
	again: "Try again",
	details: "What it did",
	busy: "Something else is being installed right now. Try again in a moment.",
	locked: "The settings are locked there. Unlock them to install.",
	unknown: "It is not found where it would be installed from."
};
function Pr(e, t) {
	let n = {
		...Nr,
		...t.words
	}, r = t.info, i = r.title || r.package, a = (e) => e.split("{name}").join(i), o = (e, t = "", n) => {
		let r = document.createElement(e);
		return t && (r.className = t), n !== void 0 && (r.textContent = n), r;
	}, s = (e, t = "") => Object.assign(o("button", t, e), { type: "button" }), c = o("div", "cp-page cp-install"), l = o("div", "card"), u = o("div", "cp-install-head");
	r.image && u.append(Object.assign(o("img", "cp-picture"), {
		alt: "",
		src: r.image
	}));
	let d = o("div");
	d.append(o("h2", "", i)), r.title && r.title !== r.package && d.append(o("p", "cp-meta", r.package)), u.append(d), l.append(u), r.text && l.append(o("p", "cp-text", r.text));
	let f = t.targets.find((e) => e.id === t.chosen && !e.unavailable) ?? t.targets.find((e) => !e.unavailable) ?? null, p = /* @__PURE__ */ new Map(), m = o("fieldset", "cp-where");
	if (t.targets.length > 1) {
		m.append(o("legend", "", n.where));
		for (let e of t.targets) {
			let t = o("label", "cp-check"), n = Object.assign(o("input"), {
				type: "radio",
				name: "cp-install-where",
				value: e.id,
				checked: e === f,
				disabled: !!e.unavailable
			}), r = o("span");
			r.append(e.label);
			let i = o("small", "hint", e.unavailable || e.hint || "");
			i.hidden = !(e.unavailable || e.hint), r.append(i), t.append(n, r), n.addEventListener("change", () => {
				f = e, D();
			}), m.append(t);
		}
		l.append(m);
	}
	let h = o("p", "cp-msg");
	h.hidden = !0, h.setAttribute("role", "status");
	let g = o("progress");
	g.hidden = !0;
	let _ = o("details"), v = o("pre");
	_.append(o("summary", "", n.details), v), _.hidden = !0;
	let y = o("div", "cp-ask");
	y.hidden = !0;
	let b = o("div", "cp-say");
	if (b.hidden = !0, r.examples?.length) {
		b.append(o("p", "", n.say));
		let e = o("ul", "cp-examples");
		for (let t of r.examples.slice(0, 4)) e.append(o("li", "", `“${t}”`));
		b.append(e);
	}
	let x = o("div", "row"), S = s(n.install), C = s(n.notNow, "secondary");
	x.append(S, C), l.append(h, g, _, y, b, x), c.append(l);
	let w = !1, ee = !1, T = null, E = (e, t = !1) => {
		h.textContent = e, h.className = t ? "cp-msg bad" : "cp-msg", h.hidden = !e;
	};
	function D() {
		if (w) return;
		let e = f ? p.get(f.id) : null;
		y.hidden = !0, S.hidden = !f || e === !0, S.textContent = f?.action || n.install, S.disabled = !f?.panel.installer, C.textContent = e === !0 ? n.close : n.notNow, b.hidden = e !== !0, E(e === !0 ? n.installed : "");
	}
	for (let e of t.targets) !e.unavailable && e.panel.installer && e.panel.installer.installed(r.package).then((t) => {
		p.set(e.id, t);
		let r = [...m.querySelectorAll("input")].find((t) => t.value === e.id)?.parentElement?.querySelector("small");
		t && r && (r.hidden = !1, r.textContent = n.installed), D();
	});
	let O = (e, t, r) => new Promise((i) => {
		if (y.replaceChildren(o("p", "cp-ask-q", e)), t.length) {
			let e = o("ul");
			for (let n of t) e.append(o("li", "", n));
			y.append(e);
		}
		let a = o("div", "row"), c = s(r, "danger"), l = s(n.cancel, "secondary");
		c.onclick = () => i(!0), l.onclick = () => i(!1), a.append(c, l), y.append(a), y.hidden = !1;
	}), k = (e) => new Promise((t) => setTimeout(t, e));
	async function A() {
		let e = f, i = e?.panel.installer;
		if (e && i && !w) {
			if (e.canChange && !e.canChange() && !await e.unlock?.()) return E(n.locked, !0);
			w = !0, S.hidden = !0, C.hidden = !0, m.disabled = !0, _.hidden = !0, v.textContent = "", E(n.checking);
			try {
				let o = await i.check(r.package);
				E("");
				let s = !0;
				if (o.checked && o.downgrades?.length ? s = await O(n.downgrades, o.downgrades.map((e) => `${e.name} ${e.from} → ${e.to}`), n.anyway) : o.reason === "pip-failed" && (s = await O(n.wouldFail, [], n.anyway)), y.hidden = !0, !s) return;
				let c;
				try {
					c = await i.install(r.package);
				} catch (t) {
					if (t instanceof jr && t.locked && e.unlock && await e.unlock()) c = await i.install(r.package);
					else throw t;
				}
				E(c.note || a(n.running)), g.hidden = !1, g.removeAttribute("value");
				let l = [...c.lines ?? []];
				for (v.textContent = l.join("\n"), _.hidden = !l.length; c.state === "running";) {
					if (await k(t.every ?? 1e3), ee && c.note) return;
					c = await i.job(c.id, c.next ?? l.length), c.lines?.length && (l.push(...c.lines), v.textContent = l.join("\n"), _.hidden = !1), c.state === "running" && E(c.note || a(n.running));
				}
				g.hidden = !0, c.state === "done" && !c.returncode ? (p.set(e.id, !0), T = e, E(a(n.done)), b.hidden = !r.examples?.length, C.textContent = n.close, t.onInstalled?.(e, c)) : (E(c.note || a(n.failed), !0), S.textContent = n.again, S.hidden = !1);
			} catch (e) {
				g.hidden = !0;
				let t = e instanceof jr ? e.status : 0;
				E(t === 409 ? n.busy : e instanceof jr && e.locked ? n.locked : t === 404 ? n.unknown : `${a(n.failed)} ${e instanceof Error ? e.message : ""}`.trim(), !0), S.textContent = n.again, S.hidden = !1;
			} finally {
				w = !1, C.hidden = !1, m.disabled = !1, S.hidden = T === e;
			}
		}
	}
	return new Promise((i) => {
		S.addEventListener("click", () => void A()), C.addEventListener("click", () => e.closePage()), D(), e.showPage(c, {
			id: `install:${r.package}`,
			title: n.title,
			closeLabel: n.close,
			onClose: () => {
				ee = !0, t.onClose?.(), i(T);
			}
		});
	});
}
// src/panel/locked.ts
var Fr = ".ovosbackup", Ir = 6e5, Lr = (e) => {
	let t = new Uint8Array(e), n = "";
	for (let e = 0; e < t.length; e += 32768) n += String.fromCharCode(...t.subarray(e, e + 32768));
	return btoa(n);
}, Rr = (e) => Uint8Array.from(atob(e), (e) => e.charCodeAt(0)), zr = null;
function Br(e) {
	let t = window;
	return t.OvosNobleCrypto ? Promise.resolve(t.OvosNobleCrypto) : zr ??= new Promise((n, r) => {
		let i = document.createElement("script");
		i.src = e("static/vendor/noble/noble-crypto.js"), i.onload = () => t.OvosNobleCrypto ? n(t.OvosNobleCrypto) : r(/* @__PURE__ */ Error("no crypto library")), i.onerror = () => {
			zr = null, r(/* @__PURE__ */ Error("no crypto library"));
		}, document.head.append(i);
	});
}
async function Vr(e, t, n, r, i) {
	let a = new TextEncoder().encode(e), o = globalThis.isSecureContext === !1 ? void 0 : globalThis.crypto?.subtle;
	if (o) {
		let e = await o.importKey("raw", a, "PBKDF2", !1, ["deriveKey"]), i = await o.deriveKey({
			name: "PBKDF2",
			hash: "SHA-256",
			salt: t,
			iterations: n
		}, e, {
			name: "AES-GCM",
			length: 256
		}, !1, ["encrypt", "decrypt"]);
		return {
			encrypt: async (e) => new Uint8Array(await o.encrypt({
				name: "AES-GCM",
				iv: r
			}, i, e)),
			decrypt: async (e) => new Uint8Array(await o.decrypt({
				name: "AES-GCM",
				iv: r
			}, i, e))
		};
	}
	let s = await Br(i), c = await s.pbkdf2Async(s.sha256, a, t, {
		c: n,
		dkLen: 32
	});
	return {
		encrypt: async (e) => s.gcm(c, r).encrypt(e),
		decrypt: async (e) => s.gcm(c, r).decrypt(e)
	};
}
async function Hr(e, t, n, r, i) {
	let a = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)), o = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12)), s = await (await Vr(t, a, Ir, o, i)).encrypt(new Uint8Array(e));
	return JSON.stringify({
		ovos: "backup",
		v: 1,
		name: n,
		type: r,
		iter: Ir,
		salt: Lr(a),
		iv: Lr(o),
		data: Lr(s)
	});
}
function Ur(e) {
	try {
		let t = JSON.parse(e);
		return t && t.ovos === "backup" && typeof t.data == "string" && t.salt && t.iv ? t : null;
	} catch {
		return null;
	}
}
async function Wr(e, t, n, r) {
	let i = await Vr(t, Rr(e.salt), Number(e.iter) || Ir, Rr(e.iv), r), a;
	try {
		a = await i.decrypt(Rr(e.data));
	} catch {
		throw Error("wrong");
	}
	return {
		bytes: a,
		name: Gr(e, n),
		type: e.type || "application/gzip"
	};
}
function Gr(e, t) {
	let n = typeof e.name == "string" ? e.name.replace(/[\\/\x00-\x1f]/g, "_").slice(0, 150) : "";
	if (n) return n;
	let r = String(t || "file").replace(/\.ovosbackup$/i, "");
	return /\.[a-z0-9]{1,10}$/i.test(r) ? r : `${r}.tar.gz`;
}
function Kr(e) {
	return String(e || "file").replace(/(\.tar)?\.[a-z0-9]{1,10}$/i, "") + Fr;
}
// src/panel/draw.ts
var qr = {
	"common.save": "Save",
	"common.delete": "Delete",
	"common.play": "Play",
	"common.stop": "Stop",
	"common.download": "Download",
	"common.upload": "Upload",
	"common.refresh": "Refresh",
	"common.cancel": "Cancel",
	"common.rename": "Save name",
	"common.sure": "Are you sure?",
	"common.saved": "Saved.",
	"common.done": "Done.",
	"common.nomatch": "That did not match, so nothing was sent.",
	"common.loading": "Loading …",
	"common.more": "More",
	"common.newer": "This part of the page needs a newer version.",
	"common.name": "Name",
	"common.none": "Nothing here yet.",
	"common.password_set": "A password is set; leave empty to keep it.",
	"common.noanswer": "The skill or plugin did not answer. Is it running?",
	"common.needed": "Fill in: {fields}",
	"common.nofile": "The answer carried no file.",
	"common.noqr": "The answer carried no code to show.",
	"common.qr.here": "No camera? Open it here",
	"common.qr.copy": "Copy the link",
	"common.qr.copied": "Copied.",
	"common.upload.pick": "Choose a file first.",
	"common.upload.kind": "It can take: {accept}",
	"common.upload.big": "The file is larger than {mb} MB.",
	"common.upload.busy": "Sending …",
	"common.all": "All",
	"common.advanced": "Advanced",
	"common.yes": "Yes",
	"common.locked": "The settings are locked. Unlock them to change this.",
	"common.unlock": "Unlock",
	"common.job.details": "What it did",
	"common.search": "Search",
	"common.lock.pass": "Passphrase",
	"common.lock.optional": "Optional. With one, the file can only be opened with it – it is locked here in your browser, and the device never sees it.",
	"common.lock.required": "Needed. The file is locked here in your browser, and the device never sees it.",
	"common.lock.needed": "This needs a passphrase.",
	"common.lock.locking": "Locking the file …",
	"common.lock.locked": "Saved, locked with your passphrase. Without it, the file cannot be opened – not even by us.",
	"common.lock.ask": "This file is locked. Its passphrase:",
	"common.lock.wrong": "That passphrase does not open this file.",
	"common.lock.open": "Open",
	"common.type": "Type {word} to go on",
	"module.tts.title": "The voice",
	"module.stt.title": "Speech recognition",
	"module.ww.title": "The wake word",
	"module.ww.none": "No wake word uses this plugin yet.",
	"module.ww.inUse": "in use",
	"module.ww.use": "Use as the wake word",
	"module.active": "This is the one in use.",
	"module.fallback": "This is the fallback, used when the one in use fails.",
	"module.unused": "This is not in use.",
	"module.use": "Use this",
	"module.useFallback": "Use as fallback",
	"module.test": "Hear it",
	"module.test.sentence": "Hello, this is how I sound.",
	"provider.title": "The provider",
	"provider.on": "It is on: the assistant searches it when you ask for something to play.",
	"provider.off": "It is off: the assistant does not search it.",
	"provider.allOff": "All media providers are turned off in the OCP pipeline’s configuration, so none is searched.",
	"provider.turnOn": "Turn on",
	"provider.turnOff": "Turn off",
	"provider.restart": "The assistant picks a change up when it starts again."
}, Jr = {
	"the skill or plugin did not answer; is it running?": "common.noanswer",
	"the answer carried no file": "common.nofile"
};
function Yr(e) {
	if (typeof e == "string") return e;
	if (e && typeof e == "object" && typeof e.key == "string") return e.key;
}
function Xr(e, t, n) {
	let r = t.page, i = r.id, a = r.en ?? {}, o = t.strings ?? {}, s = n.common ?? {}, c = {}, l = [], u = [], d = (e, t, n) => {
		let r = document.createElement(e);
		return t && (r.className = t), n !== void 0 && (r.textContent = n), r;
	};
	function f(e) {
		if (!e) return "";
		let t = typeof e == "string" ? e : e.key;
		return o[t] ?? s[t] ?? a[t] ?? qr[t] ?? (typeof e == "object" ? e.label ?? e.en : void 0) ?? t;
	}
	function p(e) {
		if (e instanceof jr && e.locked) return n.onLocked?.(), f("common.locked");
		let t = e instanceof Error ? e.message : String(e);
		return Jr[t] ? f(Jr[t]) : a[t] || o[t] ? f(t) : t;
	}
	function m(e, t) {
		try {
			let r = {
				day: "numeric",
				month: "short",
				year: "numeric"
			};
			return t && Object.assign(r, {
				hour: "2-digit",
				minute: "2-digit"
			}), (/* @__PURE__ */ new Date(Number(e) * 1e3)).toLocaleString(n.lang || void 0, r);
		} catch {
			return "";
		}
	}
	let h = (e, t) => String(t).split(".").reduce((e, t) => e?.[t], e), g = (e) => Array.isArray(e) ? e.length > 0 : !!e;
	function _(e, t) {
		return String(e).replace(/\{([a-z_][a-z0-9_.]*)(?::(date|time))?(?:@([A-Za-z0-9_.-]+))?\}/g, (e, n, r, i) => {
			let a = h(t, n);
			if (a == null) return "";
			if (r) return m(a, r === "time");
			if (i) {
				let e = `${i}.${String(a)}`, n = f(e);
				return n === e ? "" : _(n, t);
			}
			return Array.isArray(a) ? a.join(", ") : String(a);
		});
	}
	function v(e, t) {
		if (!e) return !0;
		let n = e.startsWith("!"), r = g(h(t, n ? e.slice(1) : e));
		return n ? !r : r;
	}
	function y(e) {
		let t = d("p", "cp-msg");
		return t.setAttribute("role", "status"), t.setAttribute("aria-live", "polite"), t.hidden = !0, e.append(t), (e, n = !1) => {
			t.textContent = e, t.classList.toggle("bad", n), t.hidden = !e;
		};
	}
	function b(e, t) {
		let n = d("button", "", f(e.label));
		return n.type = "button", n.className = e.send && /delete|remove|forget|reset|wipe|erase/i.test(e.send) ? "danger" : e.download || e.secondary ? "secondary" : "", n.addEventListener("click", t), n;
	}
	let x = () => !!n.canChange && !n.canChange(), S = (e) => e.download ? e.privileged === !0 : e.privileged !== !1;
	function C(e, t = !0) {
		return t && (e.dataset.needsToken = "", x() && (e.disabled = !0, e.title = f("common.locked"))), e;
	}
	function w(e, t, n, r) {
		let i = d("div", "cp-ask");
		i.append(d("p", "cp-ask-q", f(e.confirm || "common.sure")));
		let a = d("div", "row"), o = null;
		e.confirm_text && (o = d("input"), o.type = "text", o.autocapitalize = "characters", o.placeholder = e.confirm_text, o.setAttribute("aria-label", f("common.type").replace("{word}", e.confirm_text)), i.append(o));
		let s = () => {
			i.remove(), t.hidden = !1;
		}, c = b({
			label: e.confirm_text ? e.label : "common.yes",
			send: e.send
		}, () => {
			o && o.value.trim() !== e.confirm_text ? (r(f("common.nomatch"), !0), s()) : (s(), n());
		});
		a.append(c, b({
			label: "common.cancel",
			secondary: !0
		}, s)), i.append(a), t.hidden = !0, t.after(i), (o ?? c).focus();
	}
	function ee(e, t, n) {
		return new Promise((r) => {
			let i = d("div", "cp-ask cp-pass"), a = d("label", "cp-field");
			a.append(d("span", "", f("common.lock.pass")));
			let o = d("input");
			o.type = "password", o.autocomplete = "new-password", a.append(o), i.append(a, d("p", "hint", f(t)));
			let s = d("div", "row"), c = (t) => {
				i.remove(), e.hidden = !1, r(t);
			};
			s.append(b({ label: n }, () => c(o.value)), b({
				label: "common.cancel",
				secondary: !0
			}, () => c(null))), o.addEventListener("keydown", (e) => {
				e.key === "Enter" && c(o.value);
			}), i.append(s), e.hidden = !0, e.after(i), o.focus();
		});
	}
	function T(e, t) {
		let n = d("a");
		n.href = URL.createObjectURL(e), n.download = t, document.body.append(n), n.click(), n.remove(), setTimeout(() => URL.revokeObjectURL(n.href), 3e4);
	}
	async function E(t, n, r, a) {
		let o = await ee(a, t.lock === "required" ? "common.lock.required" : "common.lock.optional", "common.download");
		if (o === null) return;
		if (!o && t.lock === "required") return r(f("common.lock.needed"), !0);
		let { blob: s, name: c } = await e.download(i, t.ref ?? "", n ?? "", !!t.privileged);
		if (!o) return T(s, c);
		r(f("common.lock.locking"));
		let l = await Hr(await s.arrayBuffer(), o, c, s.type, (t) => e.url(t));
		T(new Blob([l], { type: "application/json" }), Kr(c)), r(f("common.lock.locked"));
	}
	function D(t, r, a, o, s) {
		let l = () => {
			if (t.download && t.lock) {
				E(t, r, a, o).catch((e) => a(p(e), !0));
				return;
			}
			if (t.download) {
				e.download(i, t.ref ?? "", r ?? "", !!t.privileged).then(({ blob: e, name: t }) => T(e, t)).catch((e) => a(p(e), !0));
				return;
			}
			if (t.send && n.onTap?.(t.send, {
				key: r,
				data: t.data
			}) === !0) {
				a(f(t.done || "common.done")), s?.(null);
				return;
			}
			let l = t.open && !n.onOpen ? window.open("", "_blank") : null;
			e.post(i, t.privileged === !1 ? "/act-open" : "/act", {
				ref: t.ref,
				key: r,
				params: c
			}).then((e) => {
				if (t.open) {
					let r = h(e, t.open);
					if (typeof r == "string" && /^https?:\/\//i.test(r)) {
						if (n.onOpen?.(r) !== !0) {
							if (l) l.opener = null, l.location.href = r;
							else {
								a(""), O(o, r, f(t.label ?? "common.more"));
								return;
							}
						}
					} else l?.close();
				}
				a(f(t.done || "common.done")), s?.(e);
			}).catch((e) => {
				l?.close(), a(p(e), !0);
			});
		};
		t.confirm || t.confirm_text ? w(t, o, l, a) : l();
	}
	function O(e, t, n) {
		e.parentElement?.querySelector(":scope > a.cp-open")?.remove();
		let r = d("a", "cp-link cp-open", `${n} ↗`);
		r.href = t, r.target = "_blank", r.rel = "noopener noreferrer", e.after(r);
	}
	function k(e) {
		let t = d("section", "card");
		return e.heading && t.append(d("h2", "", f(e.heading))), t;
	}
	let A = () => l.forEach((e) => e()), j = (e, t) => {
		let n = Number(e);
		n >= 2 && u.push(setInterval(t, Math.min(n, 3600) * 1e3));
	}, te = {
		text(e) {
			let t = d("p", "hint", e.text ? f(e.text) : void 0), n = e.link;
			if (n && typeof n.url == "string" && /^https?:\/\//i.test(n.url)) {
				let e = d("a", "cp-link", f(n.label ?? "common.more"));
				e.href = n.url, e.target = "_blank", e.rel = "noopener noreferrer", t.append(d("br"), e);
			}
			if (!e.steps && !e.heading) return t;
			let r = e.heading ? k(e) : d("div");
			if ((e.text || !e.steps) && r.append(t), e.steps) {
				let t = d("ol", "cp-steps");
				for (let n of e.steps) t.append(d("li", "", f(n)));
				r.append(t);
			}
			return r;
		},
		unknown() {
			return d("p", "hint", f("common.newer"));
		},
		choice(e) {
			let t = d("div", "tabs");
			t.setAttribute("role", "group");
			let n = e.options;
			return c[e.param] = n[0]?.value, n.forEach((n, r) => {
				let i = d("button", "", f(n.label));
				i.type = "button", i.setAttribute("aria-pressed", r === 0 ? "true" : "false"), i.addEventListener("click", () => {
					c[e.param] = n.value, t.querySelectorAll("button").forEach((e) => e.setAttribute("aria-pressed", e === i ? "true" : "false")), A();
				}), t.append(i);
			}), t;
		},
		status(t) {
			let n = k(t), r = d("p"), a = d("dl", "cp-rows"), o = d("div", "row");
			n.append(r, a, o);
			let s = y(n);
			n.hidden = !0;
			let u = () => e.post(i, "/query", {
				ref: t.ref,
				params: c
			}).then((e) => {
				n.hidden = !v(t.show, e), r.hidden = !t.text, r.textContent = t.text ? _(f(t.text), e) : "", a.replaceChildren();
				for (let n of t.rows ?? []) {
					if (!v(n.when, e)) continue;
					let t = n.text ? _(f(n.text), e) : _(n.value ?? "", e), r = d("dd", n.label ? "" : "cp-note", t || (n.empty ? f(n.empty) : ""));
					n.label && a.append(d("dt", "", f(n.label))), a.append(r);
				}
				o.replaceChildren();
				for (let n of t.actions ?? []) {
					if (!v(n.when, e)) continue;
					let t = C(b(n, () => D(n, null, s, t, () => {
						u(), A();
					})), S(n));
					o.append(t);
				}
			}).catch((e) => {
				n.hidden = !!t.show, t.show || s(p(e), !0);
			});
			return l.push(() => void u()), u(), j(t.refresh, () => void u()), n;
		},
		job(t) {
			let n = k(t);
			n.classList.add("cp-job");
			let r = d("p"), a = document.createElement("progress");
			a.max = 100;
			let o = d("details"), s = d("pre");
			o.append(d("summary", "", f("common.job.details")), s), n.append(r, a, o), n.hidden = !0;
			let p = "idle", m = 0, h = () => (m = Date.now(), e.post(i, "/query", {
				ref: t.ref,
				params: c
			}).then((e) => {
				let i = e ?? {}, c = i.state || "idle", l = c === "idle";
				n.hidden = l && !t.empty, r.className = c === "failed" ? "cp-msg bad" : c === "done" ? "cp-msg ok" : "", r.textContent = l ? t.empty ? f(t.empty) : "" : _(f(i.text ?? ""), i), a.hidden = c !== "running", typeof i.progress == "number" ? a.value = i.progress : a.removeAttribute("value");
				let u = i.lines ?? [];
				o.hidden = !u.length, s.textContent = u.join("\n"), p === "running" && c !== "running" && A(), p = c;
			}).catch(() => {
				n.hidden = !0;
			}));
			return l.push(() => {
				p !== "running" && h();
			}), h(), u.push(setInterval(() => {
				Date.now() - m >= (p === "running" ? 1e3 : 5e3) && h();
			}, 1e3)), n;
		},
		actions(e) {
			let t = k(e), n = d("div", "row");
			t.append(n);
			let r = y(t);
			for (let t of e.actions) {
				let e = C(b(t, () => D(t, null, r, e, A)), S(t));
				n.append(e);
			}
			return t;
		},
		list(t) {
			let n = d("div", "cp-list-holder"), r = d("div"), a = y(r), o = t.key || "id", s = [], u = "", m = null, g = null;
			t.filter && (g = d("label", "cp-filter", `${f(t.filter.label)} `), m = d("select"), g.append(m), m.addEventListener("change", () => {
				u = m.value, te(s);
			}));
			function x(n) {
				let r = d("li"), s = n[o] == null ? "" : String(n[o]), l = _(t.title || `{${o}}`, n);
				if (t.rename && v(t.rename.when, n)) {
					let o = d("span", "row"), u = d("input");
					u.type = "text", t.rename.max_length && (u.maxLength = t.rename.max_length), u.value = String(n[t.rename.field] ?? l), u.setAttribute("aria-label", f("common.name")), o.append(u, b({
						label: t.rename.label || "common.rename",
						secondary: !0
					}, () => {
						e.post(i, t.rename.privileged === !1 ? "/act-open" : "/act", {
							ref: `${t.ref}.rename`,
							key: s,
							value: u.value.trim(),
							params: c
						}).then(() => {
							a(f("common.saved")), M();
						}).catch((e) => a(p(e), !0));
					})), r.append(o);
				} else r.append(d("span", "cp-title", l));
				t.text && r.append(d("span", "cp-text", _(t.text, n))), t.meta && r.append(d("span", "cp-meta", _(f(t.meta), n)));
				let u = d("span", "row");
				for (let e of t.actions ?? []) {
					if (!v(e.when, n)) continue;
					let t = C(b(e, () => D(e, s, a, t, () => {
						M(), A();
					})), S(e));
					u.append(t);
				}
				if (u.children.length && r.append(u), t.picture) {
					let a = n[t.picture], o = typeof a == "string" && /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,99}$/.test(a), s = d(o ? "img" : "span", "cp-picture");
					o && (s.src = e.url(`pages/${encodeURIComponent(i)}/${encodeURIComponent(a)}`), s.alt = "");
					let c = d("div", "cp-row-body");
					for (; r.firstChild;) c.append(r.firstChild);
					r.className = "cp-with-picture", r.append(s, c);
				}
				return r;
			}
			function w(e, n) {
				let r = k({ heading: e }), i = d("ul", "cp-list");
				n.length || i.append(d("li", "empty", f(t.empty || "common.none")));
				for (let e of n) i.append(x(e));
				return r.append(i), r;
			}
			function ee(e) {
				let n = /* @__PURE__ */ new Set();
				for (let r of e) {
					let e = r[t.filter.by];
					e != null && e !== "" && n.add(String(e));
				}
				u && !n.has(u) && (u = ""), m.replaceChildren();
				for (let e of ["", ...[...n].sort()]) {
					let n = d("option", "", e || f(t.filter.all || "common.all"));
					n.value = e, n.selected = e === u, m.append(n);
				}
			}
			let T = "", E = null;
			if (t.search) {
				E = d("input", "cp-search"), E.type = "search", E.maxLength = 100;
				let e = f(t.search.placeholder ?? "common.search");
				E.placeholder = e, E.setAttribute("aria-label", e);
				let n;
				E.addEventListener("input", () => {
					clearTimeout(n), n = setTimeout(() => {
						T = E.value.trim(), M();
					}, 300);
				});
			}
			let O = (e) => !T || `${_(t.title || `{${o}}`, e)} ${t.text ? _(t.text, e) : ""}`.toLowerCase().includes(T.toLowerCase());
			function te(e) {
				let i = (u ? e.filter((e) => String(e[t.filter.by]) === u) : e).filter(O);
				if (n.replaceChildren(), n.hidden = !!t.hide_empty && !e.length, g && n.append(g), t.split) {
					let e = i.filter((e) => !e[t.split.by]), r = i.filter((e) => !!e[t.split.by]);
					n.append(w(t.split.false, e)), r.length && n.append(w(t.split.true, r));
				} else n.append(w(t.heading, i));
				n.append(r);
			}
			let M = () => e.post(i, "/query", {
				ref: t.ref,
				params: T ? {
					...c,
					search: T
				} : c
			}).then((e) => {
				let n = h(e, t.items || "items");
				s = (Array.isArray(n) ? n : []).map((e) => typeof e == "string" ? { [o]: e } : e), m && ee(s), te(s);
			}).catch((e) => {
				n.replaceChildren();
				let i = t.heading || t.split?.false, o = i ? k({ heading: i }) : n;
				o.append(r), o !== n && n.append(o), a(p(e), !0);
			});
			if (n.append(r), l.push(() => void M()), M(), j(t.refresh, () => void M()), !E) return n;
			let N = d("div", "cp-searched");
			return N.append(E, n), N;
		},
		module(t) {
			let r = k({ heading: t.heading || `module.${t.kind}.title` }), a = d("p"), o = d("div", "row");
			r.append(a, o);
			let s = y(r), c = `${t.ref}.module`;
			function u(r) {
				if (o.replaceChildren(), t.kind === "ww") {
					let e = r.words ?? [];
					if (!e.length) {
						a.textContent = f("module.ww.none");
						return;
					}
					a.textContent = f(r.active ? "module.active" : "module.unused");
					let t = d("ul", "plain");
					for (let n of e) {
						let e = d("li");
						e.append(d("strong", "", n.name), document.createTextNode(" ")), n.active ? e.append(d("span", "badge", f("module.ww.inUse"))) : e.append(b({
							label: "module.ww.use",
							secondary: !0
						}, () => m("wake_word", n.name))), t.append(e);
					}
					o.append(t);
				} else a.textContent = f(r.active ? "module.active" : r.fallback ? "module.fallback" : "module.unused"), r.active || o.append(b({ label: "module.use" }, () => m("module"))), !r.active && !r.fallback && o.append(b({
					label: "module.useFallback",
					secondary: !0
				}, () => m("fallback_module"))), r.active && t.kind === "tts" && o.append(b({
					label: "module.test",
					secondary: !0
				}, () => {
					e.post(i, "/module/test", {
						ref: c,
						text: f("module.test.sentence"),
						lang: n.lang
					}).then(() => s(f("common.done"))).catch((e) => s(p(e), !0));
				}));
			}
			function m(t, n) {
				e.post(i, "/module", n ? {
					ref: c,
					as: t,
					word: n
				} : {
					ref: c,
					as: t
				}).then((e) => {
					u(e), s(f("common.done"));
				}).catch((e) => s(p(e), !0));
			}
			let h = () => e.get(i, `/module?ref=${encodeURIComponent(c)}`).then((e) => u(e)).catch((e) => s(p(e), !0));
			return l.push(() => void h()), h(), r;
		},
		provider(t) {
			let n = k({ heading: t.heading || "provider.title" }), r = d("p"), a = d("p", "hint"), o = d("div", "row");
			n.append(r, a, o);
			let s = y(n), c = `${t.ref}.provider`;
			function u(t) {
				r.textContent = f(t.enabled ? "provider.on" : "provider.off"), a.textContent = t.all_off ? f("provider.allOff") : "", a.hidden = !t.all_off, o.replaceChildren(b({
					label: t.enabled ? "provider.turnOff" : "provider.turnOn",
					secondary: t.enabled
				}, () => {
					e.post(i, "/provider", {
						ref: c,
						enabled: !t.enabled
					}).then((e) => {
						u(e), s(f("provider.restart"));
					}).catch((e) => s(p(e), !0));
				}));
			}
			let m = () => e.get(i, `/provider?ref=${encodeURIComponent(c)}`).then((e) => u(e)).catch((e) => s(p(e), !0));
			return l.push(() => void m()), m(), n;
		},
		upload(t) {
			let n = k(t), r = t.accept ?? [], a = d("input");
			a.type = "file", a.accept = r.join(",");
			let o = d("label", "cp-file");
			o.append(a), n.append(o, d("p", "hint", f("common.upload.kind").replace("{accept}", r.join(", "))));
			let s = null;
			if (t.field) {
				let e = d("label", "cp-field");
				e.append(d("span", "", f(t.field.label))), s = d("input"), s.type = "text", t.field.max_length && (s.maxLength = t.field.max_length), e.append(s), n.append(e);
			}
			let c = d("div", "row"), l = C(b({ label: "common.upload" }, () => {
				let n = a.files?.[0];
				if (!n) return u(f("common.upload.pick"), !0);
				let o = n.name.lastIndexOf("."), c = o >= 0 ? n.name.slice(o).toLowerCase() : "";
				if (!r.includes(c)) return u(f("common.upload.kind").replace("{accept}", r.join(", ")), !0);
				let d = Number(t.max_mb || 10);
				if (n.size > d * 1024 * 1024) return u(f("common.upload.big").replace("{mb}", String(d)), !0);
				l.disabled = !0, (t.unlock && c === ".ovosbackup" ? n.text().then(async (t) => {
					let i = Ur(t);
					if (!i) throw Error(f("common.upload.kind").replace("{accept}", r.join(", ")));
					let a = await ee(l, "common.lock.ask", "common.lock.open");
					if (!a) return null;
					let o = await Wr(i, a, n.name, (t) => e.url(t)).catch(() => {
						throw Error(f("common.lock.wrong"));
					});
					return {
						file: new Blob([o.bytes], { type: o.type }),
						name: o.name
					};
				}) : Promise.resolve({
					file: n,
					name: n.name
				})).then((n) => {
					if (!n) return;
					let r = new FormData();
					return r.append("ref", `${t.ref}.upload`), r.append("file", n.file, n.name), s && r.append(t.field.name, s.value.trim()), u(f("common.upload.busy")), e.upload(i, r).then(() => {
						u(f("common.done")), a.value = "", s && (s.value = ""), A();
					});
				}).catch((e) => u(p(e), !0)).finally(() => l.disabled = x());
			}));
			c.append(l), n.append(c);
			let u = y(n);
			return n;
		},
		qr(t) {
			let n = k(t);
			t.text && n.append(d("p", "", f(t.text)));
			let r = d("div", "row"), i = d("div", "cp-qr");
			i.hidden = !0;
			let a = d("canvas");
			a.setAttribute("role", "img"), a.setAttribute("aria-label", f(t.action?.label));
			let o = d("p", "hint"), s = d("p", "hint cp-qr-link"), c = d("a", "", f("common.qr.here"));
			c.target = "_blank", c.rel = "noopener";
			let l = d("button", "linklike", f("common.qr.copy"));
			l.type = "button", s.append(c, document.createTextNode(" · "), l), i.append(a, o), t.link && i.append(s), n.append(r, i);
			let u = y(n), m = null, g = () => {
				i.hidden = !0, m && clearTimeout(m), m = null;
			}, v = t.action, x = C(b(v, () => D(v, null, u, x, (n) => {
				let r = h(n ?? {}, t.field || "url");
				if (typeof r != "string" || !r || r.length > 2e3) return u(f("common.noqr"), !0);
				Qr(e).then((e) => {
					$r(a, e, r), o.textContent = t.note ? _(f(t.note), n) : "", o.hidden = !t.note, s.hidden = !(t.link && /^https?:\/\//i.test(r)), s.hidden || (c.href = r, l.textContent = f("common.qr.copy"), l.onclick = () => void navigator.clipboard?.writeText(r).then(() => l.textContent = f("common.qr.copied"))), i.hidden = !1;
					let u = t.expires ? Number(h(n, t.expires)) : 0;
					m && clearTimeout(m), m = u > 0 ? setTimeout(g, Math.min(u, 86400) * 1e3) : null;
				}).catch((e) => u(p(e), !0));
			})), S(v));
			return r.append(x), n;
		},
		form(t) {
			let r = k(t);
			t.show && (r.hidden = !0);
			let a = {};
			for (let o of t.fields) {
				let s = d("label", "cp-field"), c = d("span", "", f(o.label)), l, u;
				if (o.type === "checkbox") s.className = "cp-field check", l = d("input"), l.type = "checkbox", s.append(l, c);
				else {
					if (s.append(c), o.type === "select") {
						let r = d("select");
						l = r;
						for (let e of o.options ?? []) {
							let t = d("option", "", f(e.label));
							t.value = e.value, r.append(t);
						}
						let a = () => {
							let e = r.dataset.want;
							if (e && ![...r.options].some((t) => t.value === e)) {
								let t = d("option", "", e);
								t.value = e, r.append(t);
							}
							e && (r.value = e);
						};
						o.voices && e.get(i, `/voices?ref=${encodeURIComponent(`${t.ref}.form`)}&field=${encodeURIComponent(o.name)}&lang=${encodeURIComponent(n.lang)}`).then((e) => {
							for (let t of e.voices ?? []) {
								let e = d("option", "", t.label);
								e.value = t.value, r.append(e);
							}
							a();
						}).catch(() => void 0), o.options_from && e.post(i, "/options", {
							ref: `${t.ref}.form`,
							field: o.name
						}).then((e) => {
							let t = o.options_from, n = h(e, t.items);
							for (let e of Array.isArray(n) ? n : []) {
								let n = typeof e != "object" || !e, i = d("option", "", String(n ? e : e[t.label]));
								i.value = String(n ? e : e[t.value]), r.append(i);
							}
							a();
						}).catch(() => void 0);
					} else if (o.type === "lines") {
						let e = d("textarea");
						e.rows = 4, e.spellcheck = !1, l = e;
					} else {
						let e = d("input");
						e.type = {
							password: "password",
							number: "number",
							slider: "range",
							url: "url",
							time: "time"
						}[o.type ?? ""] ?? "text", o.type === "password" && (e.autocomplete = "new-password"), o.min !== void 0 && (e.min = String(o.min)), o.max !== void 0 && (e.max = String(o.max)), o.step !== void 0 && (e.step = String(o.step)), o.type && o.type !== "text" && o.type !== "password" && o.type !== "url" || (e.maxLength = o.max_length ?? 300), o.type === "url" && (e.placeholder = "https://", e.spellcheck = !1), o.required && (e.required = !0), l = e;
					}
					if (o.type === "slider") {
						let e = d("span", "cp-range"), t = d("output");
						u = () => {
							t.textContent = o.max === 1 && (o.min ?? 0) === 0 ? `${Math.round(Number(l.value) * 100)} %` : l.value;
						}, l.addEventListener("input", u), e.append(l, t), s.append(e);
					} else s.append(l);
				}
				r.append(s);
				let p = null;
				o.hint && (p = d("p", "hint", f(o.hint)), r.append(p)), a[o.name] = {
					field: o,
					input: l,
					label: s,
					hint: p,
					show: u
				};
			}
			function o() {
				for (let e of Object.keys(a)) {
					let t = a[e].field.show_when;
					if (!t) continue;
					let n = t.field ?? Object.keys(t)[0], r = t.field ? t.value : t[n], i = a[n]?.input;
					if (!i) continue;
					let o = i instanceof HTMLInputElement && i.type === "checkbox" ? i.checked : i.value;
					a[e].label.hidden = String(o) !== String(r), a[e].hint && (a[e].hint.hidden = a[e].label.hidden);
				}
			}
			for (let e of Object.keys(a)) a[e].input.addEventListener("change", o);
			let s = d("div", "row"), c = C(b({ label: t.save?.label || t.button || "common.save" }, () => {
				let n = {};
				for (let [e, { field: t, input: r }] of Object.entries(a)) t.type === "checkbox" ? n[e] = r.checked : t.type === "number" || t.type === "slider" ? r.value !== "" && (n[e] = Number(r.value)) : t.type === "lines" ? n[e] = r.value.split("\n").map((e) => e.trim()).filter(Boolean) : t.type === "password" ? r.value && (n[e] = r.value) : n[e] = r.value;
				let r = Object.entries(a).filter(([e, t]) => {
					let r = n[e], i = r === void 0 || r === "" || r === null || Array.isArray(r) && !r.length;
					return t.field.required && !t.set && !t.label.hidden && i;
				}).map(([, e]) => f(e.field.label));
				if (r.length) return l(f("common.needed").replace("{fields}", r.join(", ")), !0);
				e.post(i, "/form", {
					ref: `${t.ref}.form`,
					values: n
				}).then(() => {
					l(f("common.saved")), A();
				}).catch((e) => l(p(e), !0));
			}));
			s.append(c), r.append(s);
			let l = y(r);
			return e.get(i, `/form?ref=${encodeURIComponent(`${t.ref}.form`)}`).then((e) => {
				let n = e, i = n.values ?? {};
				t.show && (r.hidden = n.shown === !1);
				for (let [e, t] of Object.entries(a)) {
					let n = t.field, r = i[e];
					if (r === void 0) continue;
					let a = t.input;
					if (n.type === "checkbox") a.checked = "on" in n ? JSON.stringify(r) !== JSON.stringify(n.off) : !!r;
					else if (n.type === "password") {
						let e = !!r?.set;
						a.placeholder = e ? f("common.password_set") : "", t.set = e;
					} else if (n.type === "lines") a.value = (Array.isArray(r) ? r : r ? [String(r)] : []).join("\n");
					else {
						if (a instanceof HTMLSelectElement && r !== "" && ![...a.options].some((e) => e.value === String(r))) {
							let e = d("option", "", String(r));
							e.value = String(r), a.append(e);
						}
						a.value = String(r), a.dataset.want = String(r);
					}
					t.show?.();
				}
				o();
			}).catch((e) => l(p(e), !0)), r;
		}
	}, M = d("div", "cp-page"), N = d("div", "cp-lockbar"), P = d("p", "", f("common.locked"));
	N.append(P);
	let F = null;
	n.onUnlock && (F = d("button", "", f("common.unlock")), F.type = "button", F.addEventListener("click", async () => {
		await n.onUnlock() && I();
	}), N.append(F)), M.append(N);
	function I() {
		let e = x(), t = n.lockedWords?.() ?? {};
		P.textContent = t.text || f("common.locked"), F && (F.textContent = t.button || f("common.unlock")), N.hidden = !e || !M.querySelector("[data-needs-token]"), M.querySelectorAll("[data-needs-token]").forEach((t) => {
			t.disabled = e, t.title = e ? f("common.locked") : "";
		});
	}
	let L = null;
	for (let [e, t] of (r.blocks ?? []).entries()) {
		if (n.only && !n.only(t, e)) continue;
		let r;
		try {
			r = (te[t.type] ?? te.unknown)(t);
		} catch {
			r = te.unknown(t);
		}
		r && (t.advanced ? (L || (L = d("details", "cp-advanced"), L.append(d("summary", "", f("common.advanced")))), L.append(r)) : M.append(r));
	}
	return L && M.append(L), I(), new MutationObserver(() => {
		let e = x() && !!M.querySelector("[data-needs-token]");
		N.hidden === e && (N.hidden = !e);
	}).observe(M, {
		childList: !0,
		subtree: !0
	}), {
		el: M,
		lockChanged: I,
		reload: A,
		stop: () => u.forEach((e) => clearInterval(e))
	};
}
var Zr = null;
function Qr(e) {
	let t = window;
	return t.qrcode ? Promise.resolve(t.qrcode) : Zr ??= new Promise(async (n, r) => {
		let i = document.createElement("script");
		i.src = await e.asset?.("static/vendor/qrcode/qrcode.js").catch(() => null) ?? e.url("static/vendor/qrcode/qrcode.js"), i.onload = () => t.qrcode ? n(t.qrcode) : r(/* @__PURE__ */ Error("no QR library")), i.onerror = () => {
			Zr = null, r(/* @__PURE__ */ Error("no QR library"));
		}, document.head.append(i);
	});
}
function $r(e, t, n) {
	t.stringToBytesFuncs && (t.stringToBytes = t.stringToBytesFuncs["UTF-8"]);
	let r = t(0, "M");
	r.addData(n, "Byte"), r.make();
	let i = r.getModuleCount(), a = Math.max(3, Math.floor(240 / (i + 8))), o = (i + 8) * a;
	e.width = o, e.height = o;
	let s = e.getContext("2d");
	if (s) {
		s.fillStyle = "#ffffff", s.fillRect(0, 0, o, o), s.fillStyle = "#000000";
		for (let e = 0; e < i; e++) for (let t = 0; t < i; t++) r.isDark(e, t) && s.fillRect((t + 4) * a, (e + 4) * a, a, a);
	}
}
// src/panel/menu.ts
var ei = /^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/;
function ti(e, t) {
	let n = String(t ?? "");
	if (ei.test(n)) return n;
	let r = /^\/[\w-][\w./-]*$/.test(n) && !n.includes("..") ? n.replace(/^\//, "") : "static/nav/page-plugin.svg";
	return e.url(r).replace(/"/g, "%22");
}
var ni = {
	"nav.advanced": "Advanced",
	"nav.group.favourites": "Favourites"
}, ri = (e) => {
	try {
		return new URL(e, document.baseURI).href.replace(/"/g, "%22");
	} catch {
		return e;
	}
};
async function ii(e, t) {
	let [n, r] = await Promise.all([e.nav(), e.strings(t.lang)]);
	return ai(e, n, r, t);
}
function ai(e, t, n, r) {
	let i = (e, t = "") => e && (n[e] ?? ni[e]) || t || e || "", a = document.createElement("nav");
	if (a.className = "cp-menu", a.lang = r.lang, r.title) {
		let e = document.createElement("h1");
		e.textContent = r.title, a.append(e);
	}
	let o = (t) => {
		let n = document.createElement("button");
		n.type = "button", n.className = "cp-row", n.dataset.page = t.id;
		let a = i(t.key, t.label ?? t.id);
		n.title = t.from ? `${a} – ${t.from}` : a;
		let o = document.createElement("span");
		if (o.className = "cp-row-text", o.append(si(a)), t.from) {
			let e = document.createElement("span");
			e.className = "cp-from", e.textContent = t.from, o.append(e);
		}
		let s = document.createElement("span");
		return s.className = "cp-go", s.setAttribute("aria-hidden", "true"), s.textContent = "›", n.append(oi(e, t.icon), o, s), n.addEventListener("click", () => r.onOpen(t)), n;
	}, s = (e, t) => {
		let n = document.createElement("section");
		n.className = "cp-group";
		let r = document.createElement("div");
		r.className = "cp-list";
		for (let e of t) r.append(o(e));
		if (e) {
			let t = document.createElement("h2");
			t.textContent = e, n.append(t);
		}
		return n.append(r), n;
	}, c = new Map(t.pages.map((e) => [e.id, e])), l = (t.pinned ?? []).map((e) => c.get(e)).filter((e) => !!e);
	l.length && r.favourites !== !1 && a.append(s(i("nav.group.favourites", "Favourites"), l));
	let u = t.screen?.frame_pages === "one" && !!r.wholePanel, d = t.pages.filter((e) => (!u || e.described) && !r.leaveOut?.(e)), f = null;
	for (let e of t.groups) {
		let t = d.filter((t) => t.group === e.id);
		if (!t.length) continue;
		let n = s(e.id === "everyday" ? "" : i(e.key ?? `nav.group.${e.id}`, e.label ?? e.id), t);
		if (e.level === "advanced") {
			if (!f) {
				f = document.createElement("details"), f.className = "cp-more";
				let e = document.createElement("summary");
				e.textContent = i("nav.advanced", "Advanced"), f.append(e);
			}
			f.append(n);
		} else a.append(n);
	}
	if (f && a.append(f), u) {
		let t = r.wholePanel, n = document.createElement("button");
		n.type = "button", n.className = "cp-row cp-whole", n.dataset.page = "", n.title = t.label;
		let i = document.createElement("span");
		i.className = "cp-row-text", i.append(si(t.label));
		let o = document.createElement("span");
		o.className = "cp-go", o.setAttribute("aria-hidden", "true"), o.textContent = "›", n.append(oi(e, null, t.image), i, o), n.addEventListener("click", () => t.onOpen());
		let s = document.createElement("section");
		s.className = "cp-group";
		let c = document.createElement("div");
		c.className = "cp-list", c.append(n), s.append(c), a.append(s);
	}
	return a;
}
function oi(e, t, n) {
	if (n) {
		let e = document.createElement("img");
		return e.className = "cp-img", e.alt = "", e.src = n, e;
	}
	let r = document.createElement("span");
	r.className = "cp-icon";
	let i = ti(e, t);
	if (r.style.setProperty("--icon", `url("${ri(i)}")`), e.asset && !ei.test(i)) {
		let t = i.startsWith(e.url("")) ? i.slice(e.url("").length) : null;
		t && e.asset(t).then((e) => e && r.style.setProperty("--icon", `url("${e}")`));
	}
	return r;
}
function si(e) {
	let t = document.createElement("span");
	return t.className = "cp-name", t.textContent = e, t;
}
async function ci(e, t) {
	let [n, r] = await Promise.all([e.nav(), e.strings(t.lang)]);
	return li(e, n, r, t);
}
function li(e, t, n, r) {
	let i = (e, t = "") => e && n[e] || t || e || "", a = document.createElement("nav");
	if (a.className = "cp-menu cp-pinned", a.lang = r.lang, r.title) {
		let e = document.createElement("h1");
		e.textContent = r.title, a.append(e);
	}
	let o = document.createElement("div");
	o.className = "cp-tiles";
	let s = new Map(t.pages.map((e) => [e.id, e])), c = 0;
	for (let n of t.pinned ?? []) {
		let t = s.get(n);
		if (!t || c >= (r.max ?? 8)) continue;
		let a = r.look?.(t) ?? {};
		if (a.hidden) continue;
		let l = document.createElement("button");
		if (l.type = "button", l.className = "cp-tile", l.dataset.page = t.id, l.append(oi(e, t.icon, a.image), si(a.label || i(t.key, t.label ?? t.id))), a.hint) {
			let e = document.createElement("span");
			e.className = "cp-from", e.textContent = a.hint, l.append(e);
		}
		l.addEventListener("click", () => r.onOpen(t)), o.append(l), c += 1;
	}
	let l = document.createElement("button");
	return l.type = "button", l.className = "cp-tile cp-all", l.append(oi(e, "/static/nav/advanced.svg", r.all.image), si(r.all.label)), l.addEventListener("click", () => r.all.onOpen()), o.append(l), a.append(o), a;
}
async function ui(e, t, n) {
	let r;
	try {
		r = await e.page(t, n.lang.split(/[-_]/)[0] || "en");
	} catch {
		return !1;
	}
	if (!r?.page?.blocks) return !1;
	let i = {
		...qr,
		...await e.strings(n.lang)
	}, a = Xr(e, r, {
		lang: n.lang,
		common: i,
		onLocked: n.onLocked,
		onTap: n.onTap,
		only: n.only,
		canChange: n.canChange,
		onUnlock: n.onUnlock,
		lockedWords: n.lockedWords,
		onOpen: n.onOpen
	}), o = (e) => typeof e == "string" ? r.strings?.[e] ?? i[e] ?? r.page.en?.[e] ?? e : e && typeof e == "object" ? String(e.key) : "", s = r.page.heading ?? r.page.title;
	if (s) {
		let e = document.createElement("h1");
		e.textContent = o(typeof s == "string" ? s : s.key), a.el.prepend(e);
	}
	return a;
}
// src/panel/pagehost.ts
function di(e, t = {}) {
	let n = [].concat(t.front ?? "settings"), r = Y("div", {
		class: "page-area",
		"aria-live": "polite"
	}), i = Y("div", { class: "gui1-display content pages-only" }, r);
	t.loading && r.append(Y("p", { class: "pages-loading" }, t.loading)), e.append(i);
	let a = new Pn(i), o = null, s = null, c = "", l = () => {
		if (!o) return;
		let e = o;
		o = null, r.replaceChildren(), e.onClose?.(), o || t.onEmpty?.();
	};
	return {
		el: i,
		shell: a,
		showPage: (e, t = {}) => {
			let i = t.id ?? "host", a = n.includes(i), u = t.onBack ? Y("button", {
				class: "host-back",
				"aria-label": t.backLabel ?? "Back",
				onclick: () => t.onBack()
			}, "‹") : null, d = a ? null : Y("button", {
				class: "host-x",
				"aria-label": t.closeLabel ?? "Close",
				onclick: () => l()
			}, "×"), f = Y("h1", {});
			i === n[0] && s && f.append(Y("img", {
				class: "pages-logo",
				src: s,
				alt: ""
			})), f.append(t.title ?? (i === n[0] ? c : ""));
			let p = Y("section", { class: "page host-page" }, Y("div", { class: "host-head" }, ...u ? [u] : [], f, ...d ? [d] : [Y("span")]), e), m = o;
			return o = {
				id: i,
				onClose: t.onClose
			}, r.replaceChildren(p), m && m.onClose && m.id !== i && m.onClose(), l;
		},
		closePage: l,
		get hostPage() {
			return o?.id ?? null;
		},
		brand(e) {
			gr(i, e), s = e?.logo || null, c = e?.name || "", e?.name && typeof document < "u" && !document.title && (document.title = e.name);
		},
		stop() {
			o = null, i.remove();
		}
	};
}
// src/corners/happened.ts
var fi = "ovos.skills.fallback.", pi = (e) => {
	let t = e.data?.utterances;
	return Array.isArray(t) ? String(t[0] ?? "") : "";
};
function mi(e) {
	let t = String(e || "").replace(/\.[^.]+$/, "").replace(/^(ovos-skill-|skill-|ovos-)/, "").replace(/[-_]+/g, " ").trim();
	return t ? t[0].toUpperCase() + t.slice(1) : "";
}
function hi(e) {
	let t = String(e || "");
	return /common.?query/.test(t) ? "query" : /persona/.test(t) ? "persona" : /fallback/.test(t) ? "fallback" : /ocp|common.?play/.test(t) ? "media" : /converse/.test(t) ? "converse" : /stop/.test(t) ? "stop" : /assist|homeassistant/.test(t) ? "ha" : "skill";
}
function gi(e) {
	let t = e.map((e) => ({
		t: e.t,
		msg: {
			...e.msg,
			type: d(e.msg.type)
		}
	})), n = t.map((e) => e.msg), r = t.filter((e) => e.msg.type === "ovos.utterance.handle"), i = r.find((e) => pi(e.msg)) ?? r[0], a = t.find((e) => e.msg.type === "ovos.utterance.speak"), o = (e) => n.some((t) => e.test(t.type)), s = o(/^ovos\.intent\.handler\.error$/), c = a ? "answered" : s ? "error" : o(/^ovos\.intent\.unmatched$/) ? "unmatched" : null, l = n.find((e) => e.type === "question:action"), u = n.find((e) => e.type.startsWith(fi) && e.type.endsWith(".response") && e.data?.result), f = n.find((e) => e.type === "ovos.intent.matched" && !String(e.data?.intent_name ?? "").startsWith(fi)), p = a?.msg.data?.meta, m = a && String(p?.skill || a.msg.skill_id || "") || void 0, h = new Set(n.filter((e) => e.type.startsWith(fi) && e.type.endsWith(".start")).map((e) => e.type.slice(21).replace(/\.start$/, ""))), g = l ? {
		kind: "query",
		skill: String(l.data?.skill_id ?? "")
	} : u ? {
		kind: "fallback",
		skill: u.type.slice(21).replace(/\.response$/, "")
	} : m && h.has(m) ? {
		kind: "fallback",
		skill: m
	} : f ? {
		kind: hi(f.data?.pipeline_id),
		skill: String(f.data?.skill_id || m || "")
	} : m ? {
		kind: "skill",
		skill: m
	} : null, _ = g?.kind === "fallback" && /fallback[-_.]unknown/.test(g.skill || "");
	return {
		text: i ? pi(i.msg) : "",
		outcome: _ ? "unmatched" : c,
		by: g,
		seconds: i && a ? Math.max(0, (a.t - i.t) / 1e3) : null
	};
}
var _i = (e, t) => t ? e(`act.by.${t.kind}`, { skill: mi(t.skill) }) : "", vi = {
	answered: "✓",
	unmatched: "?",
	error: "✗"
}, yi = "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path d=\"M12 12 H52 Q56 12 56 16 V40 Q56 44 52 44\n  H30 L19 54 V44 H12 Q8 44 8 40 V16 Q8 12 12 12 Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4.5\"\n  stroke-linejoin=\"round\"/><g fill=\"none\" stroke-width=\"4\" stroke-linecap=\"round\">\n  <circle cx=\"23\" cy=\"28\" r=\"5.5\" stroke=\"#555\"/><path d=\"M17.5 28a5.5 5.5 0 0 1 11 0\" stroke=\"currentColor\"/>\n  <circle cx=\"41\" cy=\"28\" r=\"5.5\" stroke=\"#555\"/><path d=\"M35.5 28a5.5 5.5 0 0 1 11 0\" stroke=\"currentColor\"/></g></svg>";
function bi(e) {
	let t = document.createElement("button"), n = null, r, i = e.t;
	function a(e = !1) {
		t.innerHTML = `${yi}<span class="happened-mark"></span><span class="happened-label"></span>`, t.className = `gui-chip happened${e ? " open" : ""}${n ? ` ${n.outcome}` : ""}`, n && (t.querySelector(".happened-mark").textContent = vi[n.outcome] || "", t.querySelector(".happened-label").textContent = n.text ? `“${n.text}”` : i(`happened.${n.outcome}`)), t.setAttribute("aria-label", n ? `${i("act.title")}: ${n.text ? `“${n.text}”` : ""} ${i(`happened.${n.outcome}`)}`.replace(/\s+/g, " ").trim() : i("act.title"));
	}
	return e.onOpen && t.addEventListener("click", () => e.onOpen()), t.hidden = !0, {
		el: t,
		start() {
			a(), t.hidden = !1;
		},
		show(e) {
			n = e, a(!0), clearTimeout(r), r = setTimeout(() => a(), e.outcome === "answered" ? 5e3 : 9e3);
		},
		render: () => a()
	};
}
var xi = /^(ovos\.utterance\.(handle|speak)|ovos\.intent\.(matched|unmatched|handler\.error)|question:action|ovos\.skills\.fallback\..+\.(start|response))$/, Si = 6e4, Ci = 15e3, wi = class {
	onDone;
	max;
	list = [];
	constructor(e = () => {}, t = 20) {
		this.onDone = e, this.max = t;
	}
	push(e, t = {}, n = Date.now()) {
		let r = d(e);
		if (!xi.test(r)) return;
		let i = this.list[this.list.length - 1], a = r === "ovos.utterance.handle" && pi({
			type: r,
			data: t
		}), o = i && !i.done && n - i.t < Si && !i.events.some((e) => e.msg.type === "ovos.utterance.handle" && pi(e.msg));
		if (r === "ovos.utterance.handle" && !(a && o) && (i = {
			t: n,
			events: [],
			done: !1
		}, this.list.push(i), this.list.length > this.max && this.list.splice(0, this.list.length - this.max)), !i || n - (i.events[i.events.length - 1]?.t ?? i.t) > (i.done ? Ci : Si) || (i.events.push({
			t: n,
			msg: {
				type: r,
				data: t
			}
		}), i.done)) return;
		let s = gi(i.events);
		s.outcome && (i.done = !0, this.onDone(s));
	}
};
function Ti(e, t, n) {
	let r = document.createElement("div");
	r.className = "gui-happened";
	let i = (e, t, n, r) => {
		let i = document.createElement(t);
		return i.className = n, i.textContent = r, e.append(i), i;
	}, a = t.filter((e) => e.events.length).slice().reverse();
	a.length || i(r, "p", "gui-happened-empty", e("act.empty"));
	for (let t of a) {
		let a = gi(t.events), o = i(r, "div", `gui-happened-turn ${a.outcome ?? ""}`.trim(), "");
		i(o, "div", "gui-happened-time", new Date(t.t).toLocaleTimeString(n || void 0, {
			hour: "2-digit",
			minute: "2-digit"
		})), i(o, "b", "gui-happened-heard", a.text ? `“${a.text}”` : "");
		let s = a.seconds === null ? "" : e("act.seconds", { s: a.seconds.toLocaleString(n || void 0, {
			minimumFractionDigits: 1,
			maximumFractionDigits: 1
		}) }), c = a.outcome && a.outcome !== "answered" ? e(`happened.${a.outcome}`) : _i(e, a.by) || (a.outcome ? e("happened.answered") : "");
		i(o, "div", "gui-happened-by", [a.outcome ? `${vi[a.outcome]} ${c}` : c, s].filter(Boolean).join(" · "));
		for (let e of t.events) {
			if (e.msg.type !== "ovos.utterance.speak") continue;
			let t = String(e.msg.data?.utterance ?? "").replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
			t && i(o, "p", "gui-happened-said", t);
		}
	}
	return r;
}
// src/corners/listen.ts
var Ei = (e, t, n = 7, r = 13) => `<g fill="none" stroke-width="4" stroke-linecap="round">
  <circle cx="${e - r}" cy="${t}" r="${n}" stroke="#555"/><path d="M${e - r - n} ${t}a${n} ${n} 0 0 1 ${2 * n} 0" stroke="currentColor"/>
  <circle cx="${e + r}" cy="${t}" r="${n}" stroke="#555"/><path d="M${e + r - n} ${t}a${n} ${n} 0 0 1 ${2 * n} 0" stroke="currentColor"/></g>`, Di = {
	device: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="6" width="36" height="52" rx="12"
    fill="none" stroke="currentColor" stroke-width="4.5"/>${Ei(32, 30, 5.5, 8)}
    <path d="M27 44q5 3.5 10 0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`,
	house: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 30 L32 9 L56 30 V55 H8 Z" fill="none"
    stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"/>${Ei(32, 38, 5.5, 9)}</svg>`,
	external: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 50 H48 A12 12 0 0 0 48 26 A16 16 0 0 0 18 24
    A13 13 0 0 0 18 50 Z" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"/>${Ei(33, 38, 5, 8)}</svg>`,
	browser: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="10" width="52" height="44" rx="7"
    fill="none" stroke="currentColor" stroke-width="4.5"/><path d="M8 22 H56" stroke="currentColor" stroke-width="4"/>
    <g fill="currentColor"><circle cx="14" cy="16" r="2"/><circle cx="21" cy="16" r="2"/></g>${Ei(32, 38, 5, 8)}</svg>`
}, Oi = "<svg class=\"listen-shield\" viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path d=\"M32 6 L54 13 V30\n  Q54 49 32 58 Q10 49 10 30 V13 Z\" fill=\"currentColor\"/><path d=\"M22 32 l7 7 l13 -14\" fill=\"none\" stroke=\"#000\"\n  stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", ki = {
	device: 0,
	house: 1,
	external: 2
};
function Ai(e) {
	let t = String(e || "").toLowerCase().replace(/^\[|\]$/g, "");
	return t ? !t.includes(".") && !t.includes(":") || /\.(local|lan|home|home\.arpa|internal|localdomain)$/.test(t) || t === "localhost" || /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(t) ? !0 : /^(::1|f[cd][0-9a-f]{2}:|fe80:)/.test(t) : !1;
}
function ji(e) {
	return !e || e.what === "device" || e.what === "browser-local" ? "device" : [
		"house",
		"own",
		"ha"
	].includes(e.what) ? "house" : "external";
}
var Mi = (e) => String(e?.what || "").startsWith("browser") ? "browser" : ji(e);
function Ni(e, t) {
	switch (t?.what) {
		case "house": return e("privacy.house");
		case "ha": return e("privacy.ha");
		case "own": return e("privacy.own", { host: t.host });
		case "browser": return e("privacy.browser");
		case "browser-local": return e("privacy.browser.local");
		case "public": return e("privacy.public");
		case "server": return e("privacy.external", { host: t.host });
		default: return e("privacy.device");
	}
}
function Pi(e) {
	if (e && typeof e == "object" && typeof e.what == "string") return e;
	let t = String(e ?? "").trim();
	if (!t) return null;
	let n = /^(own|server):(.+)$/.exec(t);
	return n ? {
		what: n[1],
		host: n[2]
	} : [
		"device",
		"house",
		"ha",
		"public",
		"browser",
		"browser-local"
	].includes(t) ? { what: t } : t === "external" ? { what: "public" } : Ai(t) ? {
		what: "own",
		host: t
	} : {
		what: "server",
		host: t
	};
}
function Fi(e) {
	let t = document.createElement("button"), n = e.t, r = {
		hear: { what: "device" },
		voice: { what: "device" },
		think: { what: "device" },
		...e.parts
	}, i = null, a, o = !1, s = !1, c = null, l = (e) => Ni(n, e);
	function u() {
		let e = [
			"hear",
			"voice",
			"think"
		].map((e) => r[e]), a = i ? r[i] : e.reduce((e, t) => ki[ji(t)] > ki[ji(e)] ? t : e), u = ji(a);
		t.innerHTML = `${Di[Mi(a)]}${o ? Oi : ""}<span class="listen-label"></span>`, t.querySelector(".listen-label").textContent = c || l(a), t.className = `gui-chip listen ${u}${i || c ? " open" : ""}${o ? " local" : ""}${s ? " room" : ""}`, t.setAttribute("aria-label", `${n("privacy.chip")}: ${l(a)}${o ? ` · ${n("local.title")}` : ""}`);
	}
	return e.onOpen && t.addEventListener("click", () => e.onOpen()), t.hidden = !0, {
		el: t,
		set(e) {
			let t = Object.entries(e).filter(([, e]) => e);
			t.length && (r = {
				...r,
				...Object.fromEntries(t)
			}, u());
		},
		active(e, t) {
			clearTimeout(a), t ? (i = e, u()) : i === e && (a = setTimeout(() => {
				i = null, u();
			}, ji(r[e]) === "external" ? 2500 : 800));
		},
		localOnly(e, t = !1) {
			if (e !== o) {
				if (o = e, t) return u();
				c = n(e ? "local.title" : "local.off"), u(), setTimeout(() => {
					c = null, u();
				}, 3e3);
			}
		},
		get isLocalOnly() {
			return o;
		},
		room(e) {
			e !== s && (s = e, u());
		},
		get hasRoom() {
			return s;
		},
		part: (e) => r[e],
		start() {
			u(), t.hidden = !1;
		},
		render: u
	};
}
function Ii(e, t) {
	let n = document.createElement("div");
	n.className = "gui-where";
	for (let r of [
		"hear",
		"voice",
		"think"
	]) {
		let i = t.part(r), a = document.createElement("div");
		a.className = `gui-where-row ${ji(i)}`, a.innerHTML = `${Di[Mi(i)]}<span><b></b><small></small></span>`, a.querySelector("b").textContent = e(`privacy.${r}`), a.querySelector("small").textContent = Ni(e, i), n.append(a);
	}
	let r = (e, t) => Object.assign(document.createElement("p"), {
		className: e,
		textContent: t
	});
	return t.isLocalOnly && n.append(r("gui-where-local", e("local.title"))), n.append(r("gui-where-wake", e("privacy.wake"))), t.hasRoom && n.append(r("gui-where-room", e("privacy.room"))), n;
}
// src/corners/words-table.ts
var Li = {
	en: {
		"act.by.converse": "In a conversation: {skill}",
		"act.by.fallback": "Last resort: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Something to play: {skill}",
		"act.by.persona": "The assistant's personality",
		"act.by.query": "An answer to a question: {skill}",
		"act.by.skill": "{skill} answered",
		"act.by.stop": "Stopped",
		"act.empty": "Nothing yet. Say something.",
		"act.seconds": "{s} s",
		"act.title": "What happened?",
		"chip.close": "Close",
		"happened.answered": "Answered",
		"happened.error": "Something went wrong",
		"happened.unmatched": "Not understood",
		"local.off": "Online again",
		"local.title": "Local only",
		"privacy.browser": "The browser's speech service",
		"privacy.browser.local": "In the browser, on this device",
		"privacy.chip": "Privacy – where it listens",
		"privacy.device": "On this device",
		"privacy.external": "Sending to {host}",
		"privacy.ha": "Your Home Assistant",
		"privacy.hear": "Hears",
		"privacy.house": "In your home",
		"privacy.own": "Your own server – {host}",
		"privacy.public": "Sending to OpenVoiceOS' public servers",
		"privacy.room": "Audio plugins also listen to the room – only on this device; nothing is recorded or sent.",
		"privacy.think": "Thinks",
		"privacy.title": "Where it hears, speaks and thinks",
		"privacy.voice": "Speaks",
		"privacy.wake": "The wake word always listens on this device – nothing is sent before it is heard.",
		"shell.all": "All settings",
		"shell.back": "Back",
		"shell.panel": "Control panel",
		"shell.settings": "Settings",
		"shell.setup": "Setup"
	},
	da: {
		"act.by.converse": "I en samtale: {skill}",
		"act.by.fallback": "Sidste udvej: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Noget at afspille: {skill}",
		"act.by.persona": "Assistentens personlighed",
		"act.by.query": "Svar på et spørgsmål: {skill}",
		"act.by.skill": "{skill} svarede",
		"act.by.stop": "Stoppet",
		"act.empty": "Intet endnu. Sig noget.",
		"act.seconds": "{s} s",
		"act.title": "Hvad skete der?",
		"chip.close": "Luk",
		"happened.answered": "Besvaret",
		"happened.error": "Noget gik galt",
		"happened.unmatched": "Ikke forstået",
		"local.off": "Online igen",
		"local.title": "Kun lokalt",
		"privacy.browser": "Browserens taletjeneste",
		"privacy.browser.local": "I browseren, på enheden",
		"privacy.chip": "Privatliv – hvor der lyttes",
		"privacy.device": "På denne enhed",
		"privacy.external": "Sender til {host}",
		"privacy.ha": "Din Home Assistant",
		"privacy.hear": "Hører",
		"privacy.house": "I dit hjem",
		"privacy.own": "Din egen server – {host}",
		"privacy.public": "Sender til OpenVoiceOS' offentlige servere",
		"privacy.room": "Lydplugins lytter også til rummet – kun på denne enhed; intet optages eller sendes.",
		"privacy.think": "Tænker",
		"privacy.title": "Hvor den hører, taler og tænker",
		"privacy.voice": "Taler",
		"privacy.wake": "Vækkeordet lytter altid på denne enhed – intet sendes, før det er hørt.",
		"shell.all": "Alle indstillinger",
		"shell.back": "Tilbage",
		"shell.panel": "Kontrolpanel",
		"shell.settings": "Indstillinger",
		"shell.setup": "Opsætning"
	},
	de: {
		"act.by.converse": "Im Gespräch: {skill}",
		"act.by.fallback": "Letzter Ausweg: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Etwas zum Abspielen: {skill}",
		"act.by.persona": "Die Persönlichkeit des Assistenten",
		"act.by.query": "Antwort auf eine Frage: {skill}",
		"act.by.skill": "{skill} hat geantwortet",
		"act.by.stop": "Gestoppt",
		"act.empty": "Noch nichts. Sag etwas.",
		"act.seconds": "{s} s",
		"act.title": "Was ist passiert?",
		"chip.close": "Schließen",
		"happened.answered": "Beantwortet",
		"happened.error": "Etwas ist schiefgelaufen",
		"happened.unmatched": "Nicht verstanden",
		"local.off": "Wieder online",
		"local.title": "Nur lokal",
		"privacy.browser": "Der Sprachdienst des Browsers",
		"privacy.browser.local": "Im Browser, auf diesem Gerät",
		"privacy.chip": "Privatsphäre – wo zugehört wird",
		"privacy.device": "Auf diesem Gerät",
		"privacy.external": "Sendet an {host}",
		"privacy.ha": "Dein Home Assistant",
		"privacy.hear": "Hört",
		"privacy.house": "Bei dir zu Hause",
		"privacy.own": "Dein eigener Server – {host}",
		"privacy.public": "Sendet an die öffentlichen Server von OpenVoiceOS",
		"privacy.room": "Audio-Plugins hören auch den Raum – nur auf diesem Gerät; nichts wird aufgenommen oder gesendet.",
		"privacy.think": "Denkt",
		"privacy.title": "Wo es hört, spricht und denkt",
		"privacy.voice": "Spricht",
		"privacy.wake": "Das Aktivierungswort hört immer auf diesem Gerät – nichts wird gesendet, bevor es gehört wurde.",
		"shell.all": "Alle Einstellungen",
		"shell.back": "Zurück",
		"shell.panel": "Systemsteuerung",
		"shell.settings": "Einstellungen",
		"shell.setup": "Einrichtung"
	},
	sv: {
		"act.by.converse": "I ett samtal: {skill}",
		"act.by.fallback": "Sista utväg: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Något att spela: {skill}",
		"act.by.persona": "Assistentens personlighet",
		"act.by.query": "Svar på en fråga: {skill}",
		"act.by.skill": "{skill} svarade",
		"act.by.stop": "Stoppat",
		"act.empty": "Inget än. Säg något.",
		"act.seconds": "{s} s",
		"act.title": "Vad hände?",
		"chip.close": "Stäng",
		"happened.answered": "Besvarat",
		"happened.error": "Något gick fel",
		"happened.unmatched": "Inte förstått",
		"local.off": "Online igen",
		"local.title": "Endast lokalt",
		"privacy.browser": "Webbläsarens taltjänst",
		"privacy.browser.local": "I webbläsaren, på enheten",
		"privacy.chip": "Integritet – var det lyssnas",
		"privacy.device": "På den här enheten",
		"privacy.external": "Skickar till {host}",
		"privacy.ha": "Ditt Home Assistant",
		"privacy.hear": "Hör",
		"privacy.house": "I ditt hem",
		"privacy.own": "Din egen server – {host}",
		"privacy.public": "Skickar till OpenVoiceOS offentliga servrar",
		"privacy.room": "Ljudplugins lyssnar också på rummet – bara på den här enheten; inget spelas in eller skickas.",
		"privacy.think": "Tänker",
		"privacy.title": "Var den hör, talar och tänker",
		"privacy.voice": "Talar",
		"privacy.wake": "Väckningsordet lyssnar alltid på den här enheten – inget skickas innan det har hörts.",
		"shell.all": "Alla inställningar",
		"shell.back": "Tillbaka",
		"shell.panel": "Kontrollpanel",
		"shell.settings": "Inställningar",
		"shell.setup": "Konfiguration"
	},
	nb: {
		"act.by.converse": "I en samtale: {skill}",
		"act.by.fallback": "Siste utvei: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Noe å spille: {skill}",
		"act.by.persona": "Assistentens personlighet",
		"act.by.query": "Svar på et spørsmål: {skill}",
		"act.by.skill": "{skill} svarte",
		"act.by.stop": "Stoppet",
		"act.empty": "Ingenting ennå. Si noe.",
		"act.seconds": "{s} s",
		"act.title": "Hva skjedde?",
		"chip.close": "Lukk",
		"happened.answered": "Besvart",
		"happened.error": "Noe gikk galt",
		"happened.unmatched": "Ikke forstått",
		"local.off": "Tilkoblet igjen",
		"local.title": "Kun lokalt",
		"privacy.browser": "Nettleserens taletjeneste",
		"privacy.browser.local": "I nettleseren, på enheten",
		"privacy.chip": "Personvern – hvor det lyttes",
		"privacy.device": "På denne enheten",
		"privacy.external": "Sender til {host}",
		"privacy.ha": "Ditt Home Assistant",
		"privacy.hear": "Hører",
		"privacy.house": "I hjemmet ditt",
		"privacy.own": "Din egen server – {host}",
		"privacy.public": "Sender til OpenVoiceOS' offentlige servere",
		"privacy.room": "Lydplugins lytter også til rommet – bare på denne enheten; ingenting tas opp eller sendes.",
		"privacy.think": "Tenker",
		"privacy.title": "Hvor den hører, snakker og tenker",
		"privacy.voice": "Snakker",
		"privacy.wake": "Vekkeordet lytter alltid på denne enheten – ingenting sendes før det er hørt.",
		"shell.all": "Alle innstillinger",
		"shell.back": "Tilbake",
		"shell.panel": "Kontrollpanel",
		"shell.settings": "Innstillinger",
		"shell.setup": "Oppsett"
	},
	nl: {
		"act.by.converse": "In een gesprek: {skill}",
		"act.by.fallback": "Laatste redmiddel: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Iets om af te spelen: {skill}",
		"act.by.persona": "De persoonlijkheid van de assistent",
		"act.by.query": "Antwoord op een vraag: {skill}",
		"act.by.skill": "{skill} antwoordde",
		"act.by.stop": "Gestopt",
		"act.empty": "Nog niets. Zeg iets.",
		"act.seconds": "{s} s",
		"act.title": "Wat is er gebeurd?",
		"chip.close": "Sluiten",
		"happened.answered": "Beantwoord",
		"happened.error": "Er ging iets mis",
		"happened.unmatched": "Niet begrepen",
		"local.off": "Weer online",
		"local.title": "Alleen lokaal",
		"privacy.browser": "De spraakdienst van de browser",
		"privacy.browser.local": "In de browser, op dit apparaat",
		"privacy.chip": "Privacy – waar er geluisterd wordt",
		"privacy.device": "Op dit apparaat",
		"privacy.external": "Verstuurt naar {host}",
		"privacy.ha": "Je Home Assistant",
		"privacy.hear": "Luistert",
		"privacy.house": "Bij jou thuis",
		"privacy.own": "Je eigen server – {host}",
		"privacy.public": "Verstuurt naar de openbare servers van OpenVoiceOS",
		"privacy.room": "Audioplugins luisteren ook naar de kamer – alleen op dit apparaat; er wordt niets opgenomen of verstuurd.",
		"privacy.think": "Denkt",
		"privacy.title": "Waar hij luistert, spreekt en denkt",
		"privacy.voice": "Spreekt",
		"privacy.wake": "Het activeringswoord luistert altijd op dit apparaat – er wordt niets verstuurd voordat het gehoord is.",
		"shell.all": "Alle instellingen",
		"shell.back": "Terug",
		"shell.panel": "Configuratiescherm",
		"shell.settings": "Instellingen",
		"shell.setup": "Instellen"
	},
	fr: {
		"act.by.converse": "Dans une conversation : {skill}",
		"act.by.fallback": "Dernier recours : {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Quelque chose à écouter : {skill}",
		"act.by.persona": "La personnalité de l'assistant",
		"act.by.query": "Réponse à une question : {skill}",
		"act.by.skill": "{skill} a répondu",
		"act.by.stop": "Arrêté",
		"act.empty": "Rien pour l'instant. Dites quelque chose.",
		"act.seconds": "{s} s",
		"act.title": "Que s'est-il passé ?",
		"chip.close": "Fermer",
		"happened.answered": "Répondu",
		"happened.error": "Un problème est survenu",
		"happened.unmatched": "Pas compris",
		"local.off": "De nouveau en ligne",
		"local.title": "Local uniquement",
		"privacy.browser": "Le service vocal du navigateur",
		"privacy.browser.local": "Dans le navigateur, sur cet appareil",
		"privacy.chip": "Confidentialité – où l'on écoute",
		"privacy.device": "Sur cet appareil",
		"privacy.external": "Envoi à {host}",
		"privacy.ha": "Votre Home Assistant",
		"privacy.hear": "Écoute",
		"privacy.house": "Chez vous",
		"privacy.own": "Votre propre serveur – {host}",
		"privacy.public": "Envoi aux serveurs publics d'OpenVoiceOS",
		"privacy.room": "Des plugins audio écoutent aussi la pièce – uniquement sur cet appareil ; rien n’est enregistré ni envoyé.",
		"privacy.think": "Réfléchit",
		"privacy.title": "Où il écoute, parle et réfléchit",
		"privacy.voice": "Parle",
		"privacy.wake": "Le mot d'activation écoute toujours sur cet appareil – rien n'est envoyé avant qu'il soit entendu.",
		"shell.all": "Tous les réglages",
		"shell.back": "Retour",
		"shell.panel": "Panneau de configuration",
		"shell.settings": "Réglages",
		"shell.setup": "Configuration"
	},
	es: {
		"act.by.converse": "En una conversación: {skill}",
		"act.by.fallback": "Último recurso: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Algo para reproducir: {skill}",
		"act.by.persona": "La personalidad del asistente",
		"act.by.query": "Respuesta a una pregunta: {skill}",
		"act.by.skill": "Respondió {skill}",
		"act.by.stop": "Detenido",
		"act.empty": "Nada todavía. Di algo.",
		"act.seconds": "{s} s",
		"act.title": "¿Qué ha pasado?",
		"chip.close": "Cerrar",
		"happened.answered": "Respondido",
		"happened.error": "Algo salió mal",
		"happened.unmatched": "No entendido",
		"local.off": "De nuevo en línea",
		"local.title": "Solo local",
		"privacy.browser": "El servicio de voz del navegador",
		"privacy.browser.local": "En el navegador, en este dispositivo",
		"privacy.chip": "Privacidad – dónde se escucha",
		"privacy.device": "En este dispositivo",
		"privacy.external": "Enviando a {host}",
		"privacy.ha": "Tu Home Assistant",
		"privacy.hear": "Escucha",
		"privacy.house": "En tu casa",
		"privacy.own": "Tu propio servidor – {host}",
		"privacy.public": "Enviando a los servidores públicos de OpenVoiceOS",
		"privacy.room": "Los plugins de audio también escuchan la sala – solo en este dispositivo; no se graba ni se envía nada.",
		"privacy.think": "Piensa",
		"privacy.title": "Dónde escucha, habla y piensa",
		"privacy.voice": "Habla",
		"privacy.wake": "La palabra de activación siempre escucha en este dispositivo: no se envía nada antes de oírla.",
		"shell.all": "Todos los ajustes",
		"shell.back": "Atrás",
		"shell.panel": "Panel de control",
		"shell.settings": "Ajustes",
		"shell.setup": "Configuración"
	},
	ca: {
		"act.by.converse": "En una conversa: {skill}",
		"act.by.fallback": "Darrer recurs: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Alguna cosa per reproduir: {skill}",
		"act.by.persona": "La personalitat de l'assistent",
		"act.by.query": "Resposta a una pregunta: {skill}",
		"act.by.skill": "Ha respost {skill}",
		"act.by.stop": "Aturat",
		"act.empty": "Encara res. Digues alguna cosa.",
		"act.seconds": "{s} s",
		"act.title": "Què ha passat?",
		"chip.close": "Tanca",
		"happened.answered": "Respost",
		"happened.error": "Alguna cosa ha fallat",
		"happened.unmatched": "No entès",
		"local.off": "De nou en línia",
		"local.title": "Només local",
		"privacy.browser": "El servei de veu del navegador",
		"privacy.browser.local": "Al navegador, en aquest dispositiu",
		"privacy.chip": "Privadesa – on s'escolta",
		"privacy.device": "En aquest dispositiu",
		"privacy.external": "S'envia a {host}",
		"privacy.ha": "El teu Home Assistant",
		"privacy.hear": "Escolta",
		"privacy.house": "A casa teva",
		"privacy.own": "El teu propi servidor – {host}",
		"privacy.public": "S'envia als servidors públics d'OpenVoiceOS",
		"privacy.room": "Els connectors d’àudio també escolten la sala – només en aquest dispositiu; no es grava ni s’envia res.",
		"privacy.think": "Pensa",
		"privacy.title": "On escolta, parla i pensa",
		"privacy.voice": "Parla",
		"privacy.wake": "La paraula d'activació sempre escolta en aquest dispositiu: no s'envia res abans de sentir-la.",
		"shell.all": "Tota la configuració",
		"shell.back": "Enrere",
		"shell.panel": "Tauler de control",
		"shell.settings": "Configuració",
		"shell.setup": "Configuració"
	},
	gl: {
		"act.by.converse": "Nunha conversa: {skill}",
		"act.by.fallback": "Último recurso: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Algo para reproducir: {skill}",
		"act.by.persona": "A personalidade do asistente",
		"act.by.query": "Resposta a unha pregunta: {skill}",
		"act.by.skill": "Respondeu {skill}",
		"act.by.stop": "Detido",
		"act.empty": "Aínda nada. Di algo.",
		"act.seconds": "{s} s",
		"act.title": "Que pasou?",
		"chip.close": "Pechar",
		"happened.answered": "Respondido",
		"happened.error": "Algo saíu mal",
		"happened.unmatched": "Non entendido",
		"local.off": "De novo en liña",
		"local.title": "Só local",
		"privacy.browser": "O servizo de voz do navegador",
		"privacy.browser.local": "No navegador, neste dispositivo",
		"privacy.chip": "Privacidade – onde se escoita",
		"privacy.device": "Neste dispositivo",
		"privacy.external": "Enviando a {host}",
		"privacy.ha": "O teu Home Assistant",
		"privacy.hear": "Escoita",
		"privacy.house": "Na túa casa",
		"privacy.own": "O teu propio servidor – {host}",
		"privacy.public": "Enviando aos servidores públicos de OpenVoiceOS",
		"privacy.room": "Os complementos de son tamén escoitan a sala – só neste dispositivo; non se grava nin se envía nada.",
		"privacy.think": "Pensa",
		"privacy.title": "Onde escoita, fala e pensa",
		"privacy.voice": "Fala",
		"privacy.wake": "A palabra de activación sempre escoita neste dispositivo: non se envía nada antes de oíla.",
		"shell.all": "Toda a configuración",
		"shell.back": "Atrás",
		"shell.panel": "Panel de control",
		"shell.settings": "Configuración",
		"shell.setup": "Configuración"
	},
	eu: {
		"act.by.converse": "Elkarrizketa batean: {skill}",
		"act.by.fallback": "Azken aukera: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Erreproduzitzeko zerbait: {skill}",
		"act.by.persona": "Laguntzailearen nortasuna",
		"act.by.query": "Galdera baten erantzuna: {skill}",
		"act.by.skill": "{skill}-k erantzun du",
		"act.by.stop": "Geldituta",
		"act.empty": "Ezer ez oraindik. Esan zerbait.",
		"act.seconds": "{s} s",
		"act.title": "Zer gertatu da?",
		"chip.close": "Itxi",
		"happened.answered": "Erantzunda",
		"happened.error": "Zerbaitek huts egin du",
		"happened.unmatched": "Ez da ulertu",
		"local.off": "Berriro linean",
		"local.title": "Lokalean soilik",
		"privacy.browser": "Nabigatzailearen ahots-zerbitzua",
		"privacy.browser.local": "Nabigatzailean, gailu honetan",
		"privacy.chip": "Pribatutasuna – non entzuten den",
		"privacy.device": "Gailu honetan",
		"privacy.external": "{host}-(e)ra bidaltzen",
		"privacy.ha": "Zure Home Assistant",
		"privacy.hear": "Entzuten du",
		"privacy.house": "Zure etxean",
		"privacy.own": "Zure zerbitzaria – {host}",
		"privacy.public": "OpenVoiceOS-en zerbitzari publikoetara bidaltzen",
		"privacy.room": "Audio-pluginek gela ere entzuten dute – gailu honetan bakarrik; ez da ezer grabatzen ez bidaltzen.",
		"privacy.think": "Pentsatzen du",
		"privacy.title": "Non entzuten, hitz egiten eta pentsatzen duen",
		"privacy.voice": "Hitz egiten du",
		"privacy.wake": "Esnatze-hitzak beti gailu honetan entzuten du – ez da ezer bidaltzen entzun arte.",
		"shell.all": "Ezarpen guztiak",
		"shell.back": "Atzera",
		"shell.panel": "Kontrol-panela",
		"shell.settings": "Ezarpenak",
		"shell.setup": "Konfigurazioa"
	},
	it: {
		"act.by.converse": "In una conversazione: {skill}",
		"act.by.fallback": "Ultima risorsa: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Qualcosa da riprodurre: {skill}",
		"act.by.persona": "La personalità dell'assistente",
		"act.by.query": "Risposta a una domanda: {skill}",
		"act.by.skill": "Ha risposto {skill}",
		"act.by.stop": "Fermato",
		"act.empty": "Ancora niente. Di' qualcosa.",
		"act.seconds": "{s} s",
		"act.title": "Cos'è successo?",
		"chip.close": "Chiudi",
		"happened.answered": "Risposto",
		"happened.error": "Qualcosa è andato storto",
		"happened.unmatched": "Non capito",
		"local.off": "Di nuovo online",
		"local.title": "Solo locale",
		"privacy.browser": "Il servizio vocale del browser",
		"privacy.browser.local": "Nel browser, su questo dispositivo",
		"privacy.chip": "Privacy – dove si ascolta",
		"privacy.device": "Su questo dispositivo",
		"privacy.external": "Invio a {host}",
		"privacy.ha": "Il tuo Home Assistant",
		"privacy.hear": "Ascolta",
		"privacy.house": "A casa tua",
		"privacy.own": "Il tuo server – {host}",
		"privacy.public": "Invio ai server pubblici di OpenVoiceOS",
		"privacy.room": "I plugin audio ascoltano anche la stanza – solo su questo dispositivo; nulla viene registrato o inviato.",
		"privacy.think": "Pensa",
		"privacy.title": "Dove ascolta, parla e pensa",
		"privacy.voice": "Parla",
		"privacy.wake": "La parola di attivazione ascolta sempre su questo dispositivo: nulla viene inviato prima che venga sentita.",
		"shell.all": "Tutte le impostazioni",
		"shell.back": "Indietro",
		"shell.panel": "Pannello di controllo",
		"shell.settings": "Impostazioni",
		"shell.setup": "Configurazione"
	},
	"pt-br": {
		"act.by.converse": "Em uma conversa: {skill}",
		"act.by.fallback": "Último recurso: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Algo para tocar: {skill}",
		"act.by.persona": "A personalidade do assistente",
		"act.by.query": "Resposta a uma pergunta: {skill}",
		"act.by.skill": "{skill} respondeu",
		"act.by.stop": "Parado",
		"act.empty": "Nada ainda. Diga algo.",
		"act.seconds": "{s} s",
		"act.title": "O que aconteceu?",
		"chip.close": "Fechar",
		"happened.answered": "Respondido",
		"happened.error": "Algo deu errado",
		"happened.unmatched": "Não entendido",
		"local.off": "Online de novo",
		"local.title": "Só local",
		"privacy.browser": "O serviço de voz do navegador",
		"privacy.browser.local": "No navegador, neste dispositivo",
		"privacy.chip": "Privacidade – onde se ouve",
		"privacy.device": "Neste dispositivo",
		"privacy.external": "Enviando para {host}",
		"privacy.ha": "Seu Home Assistant",
		"privacy.hear": "Ouve",
		"privacy.house": "Na sua casa",
		"privacy.own": "Seu próprio servidor – {host}",
		"privacy.public": "Enviando para os servidores públicos do OpenVoiceOS",
		"privacy.room": "Os plugins de áudio também ouvem o ambiente – só neste dispositivo; nada é gravado nem enviado.",
		"privacy.think": "Pensa",
		"privacy.title": "Onde ouve, fala e pensa",
		"privacy.voice": "Fala",
		"privacy.wake": "A palavra de ativação sempre escuta neste dispositivo – nada é enviado antes de ela ser ouvida.",
		"shell.all": "Todas as configurações",
		"shell.back": "Voltar",
		"shell.panel": "Painel de controle",
		"shell.settings": "Configurações",
		"shell.setup": "Configuração"
	},
	"pt-pt": {
		"act.by.converse": "Numa conversa: {skill}",
		"act.by.fallback": "Último recurso: {skill}",
		"act.by.ha": "Home Assistant",
		"act.by.media": "Algo para reproduzir: {skill}",
		"act.by.persona": "A personalidade do assistente",
		"act.by.query": "Resposta a uma pergunta: {skill}",
		"act.by.skill": "Respondeu {skill}",
		"act.by.stop": "Parado",
		"act.empty": "Ainda nada. Diga algo.",
		"act.seconds": "{s} s",
		"act.title": "O que aconteceu?",
		"chip.close": "Fechar",
		"happened.answered": "Respondido",
		"happened.error": "Algo correu mal",
		"happened.unmatched": "Não percebido",
		"local.off": "Novamente online",
		"local.title": "Só local",
		"privacy.browser": "O serviço de voz do navegador",
		"privacy.browser.local": "No navegador, neste dispositivo",
		"privacy.chip": "Privacidade – onde se ouve",
		"privacy.device": "Neste dispositivo",
		"privacy.external": "A enviar para {host}",
		"privacy.ha": "O seu Home Assistant",
		"privacy.hear": "Ouve",
		"privacy.house": "Em sua casa",
		"privacy.own": "O seu próprio servidor – {host}",
		"privacy.public": "A enviar para os servidores públicos do OpenVoiceOS",
		"privacy.room": "Os plugins de áudio também ouvem a sala – só neste dispositivo; nada é gravado nem enviado.",
		"privacy.think": "Pensa",
		"privacy.title": "Onde ouve, fala e pensa",
		"privacy.voice": "Fala",
		"privacy.wake": "A palavra de ativação ouve sempre neste dispositivo – nada é enviado antes de ser ouvida.",
		"shell.all": "Todas as definições",
		"shell.back": "Voltar",
		"shell.panel": "Painel de controlo",
		"shell.settings": "Definições",
		"shell.setup": "Configuração"
	}
};
// src/corners/words.ts
function Ri(e) {
	let t = String(e ?? "").toLowerCase().replace("_", "-");
	if (Li[t]) return t;
	let n = t.split("-")[0];
	return n === "pt" ? t === "pt-pt" ? "pt-pt" : "pt-br" : n === "nn" || n === "no" ? "nb" : Li[n] ? n : "en";
}
function zi(e) {
	let t = Li[Ri(e)];
	return (e, n = {}) => (t[e] ?? Li.en[e] ?? e).replace(/\{(\w+)\}/g, (e, t) => String(n[t] ?? ""));
}
// src/corners/index.ts
var Bi = /* @__PURE__ */ new Map();
function Vi(e, t) {
	if (!/^[a-z0-9_-]+$/i.test(e)) throw Error(`a corner's name is letters, digits, - and _: ${e}`);
	Bi.set(e, t);
}
var Hi = () => [...Bi.keys()];
function Ui(e) {
	let t = (e) => Mn.find((t) => t === String(e ?? "").trim());
	if (typeof e == "string" && e.trim().startsWith("[")) try {
		let t = JSON.parse(e);
		Array.isArray(t) && (e = t);
	} catch {
		return [];
	}
	return Array.isArray(e) ? e.filter((e) => e && typeof e.name == "string" && e.name.trim()).map((e) => {
		let n = { name: e.name.trim() }, r = t(e.slot);
		return r && (n.slot = r), typeof e.icon == "string" && (n.icon = e.icon), typeof e.label == "string" && (n.label = e.label), (typeof e.open == "string" || typeof e.open == "function") && (n.open = e.open), typeof e.id == "string" && /^[a-z][\w-]*$/i.test(e.id) && (n.id = e.id), n;
	}) : String(e ?? "").split(",").map((e) => e.trim()).filter(Boolean).map((e) => {
		let [n, r] = e.split("@"), [i, a] = n.split(">"), o = { name: i.trim() };
		a?.trim() && (o.open = a.trim());
		let s = t(r);
		return s && (o.slot = s), o;
	});
}
var Wi = {
	settings: {
		icon: "⚙",
		slot: "top-right"
	},
	menu: {
		icon: "☰",
		slot: "top-right"
	},
	page: {
		icon: "▤",
		slot: "top-right"
	}
};
function Gi(e, t, n = {}) {
	let r = n.lang ?? navigator.language, i = {
		display: e,
		t: n.t ?? zi(r),
		lang: r,
		onBus: (t) => e.onBus?.(t) ?? (() => {}),
		sendBus: (t, n) => e.sendBus?.(t, n) ?? !1,
		openPage: (t, i, a) => void e.showPage(a, {
			id: t,
			title: i,
			closeLabel: (n.t ?? zi(r))("chip.close")
		}),
		options: n.options ?? {}
	}, a = [], o = [], s = (t, r) => {
		if (typeof t == "function") return t;
		if (typeof t != "string") return null;
		let a = /^send:([\w.:-]+)$/.exec(t);
		return a ? e.sendBus ? () => void i.sendBus(a[1], {}) : null : n.open?.(t, r) ?? null;
	};
	for (let { name: r, slot: c, icon: l, label: u, open: d, id: f } of Ui(t)) {
		let t = Bi.get(r);
		if (!t) {
			let t = Wi[r.replace(/^pages?:.*/, "page")], i = d === void 0 ? t ? n.open?.(r, u ?? "") : null : s(d, u ?? "");
			if (i) {
				let n = e.shell.icon(c ?? t?.slot ?? "top-right", {
					label: u ?? r,
					icon: l ?? t?.icon ?? "•",
					onClick: i
				});
				f && (n.el.id = f), a.push(n.remove);
			} else !t && d === void 0 && console.warn(`[gui-web] nothing in a corner is called ${r} (there are: ${Hi().join(", ")}, and with a control panel settings, menu, page:<id>)`);
			continue;
		}
		let p = d === void 0 ? void 0 : s(d, u ?? "") ?? void 0, m = t(p ? {
			...i,
			tap: p
		} : i);
		f && (m.el.id = f), m.render && o.push(m.render);
		let h = e.shell.place(c ?? m.slot, m.el);
		a.push(() => {
			h(), m.stop?.();
		});
	}
	return Object.assign(() => a.forEach((e) => e()), { render: () => o.forEach((e) => e()) });
}
var Ki = (e) => e.enabled === !0 || e.local_only === !0;
Vi("listen", (e) => {
	let t = {};
	for (let n of [
		"hear",
		"voice",
		"think"
	]) {
		let r = Pi(e.options[n]);
		r && (t[n] = r);
	}
	let n = Fi({
		t: e.t,
		parts: t,
		onOpen: e.tap ?? (() => e.openPage("gui-where", e.t("privacy.title"), Ii(e.t, n)))
	}), r = 0, i = setInterval(() => {
		(e.sendBus("ovos.local_only.status", {}) || ++r > 30) && clearInterval(i);
	}, 2e3), a = e.onBus((e, t) => {
		let r = u(e);
		if (r === "listenStart" ? n.active("hear", !0) : (r === "listenEnd" || r === "thinkStart" || r === "failed" || r === "stopped") && n.active("hear", !1), r === "speakStart" ? n.active("voice", !0) : (r === "speakEnd" || r === "stopped") && n.active("voice", !1), (e === "ovos.local_only.changed" || e === "ovos.local_only.status.response") && n.localOnly(Ki(t)), e === "ovos.gui-web.where") {
			let e = {};
			for (let n of [
				"hear",
				"voice",
				"think"
			]) {
				let r = Pi(t[n]);
				r && (e[n] = r);
			}
			n.set(e), typeof t.room == "boolean" && n.room(t.room), typeof t.local_only == "boolean" && n.localOnly(t.local_only, !0);
		}
	});
	return n.start(), {
		el: n.el,
		slot: "top-right",
		stop: () => {
			clearInterval(i), a();
		},
		render: n.render
	};
}), Vi("activity", (e) => {
	let t = new wi((e) => {
		e.outcome && n.show({
			text: e.text,
			outcome: e.outcome
		});
	}), n = bi({
		t: e.t,
		onOpen: e.tap ?? (() => e.openPage("gui-happened", e.t("act.title"), Ti(e.t, t.list, e.lang)))
	}), r = e.onBus((e, n) => t.push(e, n));
	return n.start(), {
		el: n.el,
		slot: "top-left",
		stop: r,
		render: n.render
	};
});
// src/panel/settings.ts
var qi = {
	settings: "Settings",
	all: "All settings",
	close: "Close",
	back: "Back",
	setup: "Setup",
	panel: "Control panel"
}, Ji = {
	title: "The settings are locked",
	hint: "Type the code to open them.",
	unlock: "Unlock",
	wrong: "That isn't the code.",
	keep: "Keep the settings unlocked",
	keepHint: "On this device. Without it they lock again after a while.",
	newTitle: "Set a code",
	newHint: "The code locks the settings. Choose one you remember: it is not shown again.",
	repeat: "The same code again",
	differ: "The two are not the same.",
	set: "Set the code"
}, Yi = null;
typeof window < "u" && window.addEventListener("beforeinstallprompt", (e) => {
	e.preventDefault(), Yi = e;
});
function Xi(e, t) {
	let n = () => ({
		...qi,
		...typeof t.words == "function" ? t.words() : t.words
	}), r = t.lock ?? {}, i = [], a = () => i.forEach((e) => e.reload()), o = () => {
		i.forEach((e) => e.stop()), i = [];
	};
	r.onChange?.(() => i.forEach((e) => e.lockChanged())), t.brand !== !1 && t.panel.branding?.().then((n) => n && e.brand?.({
		...n,
		logo: n.logo && n.logo.startsWith("/") && !n.logo.startsWith("//") ? t.panel.url(n.logo) : n.logo
	}));
	let s = (e, n) => {
		if (t.onTap?.(e, n) === !0) return !0;
		let r = n?.data ?? {};
		if (e.endsWith(".kiosk.fullscreen")) {
			let e = r.enabled !== !1;
			return Promise.resolve(t.fullscreen ? t.fullscreen(e) : e ? document.documentElement.requestFullscreen?.() : document.exitFullscreen?.()).catch(() => {}).then(() => setTimeout(a, 400)), !0;
		}
		if (e.endsWith(".kiosk.install")) {
			let e = Yi;
			return (t.install ? t.install() : e?.prompt?.())?.catch?.(() => {}), Yi = t.install ? Yi : null, setTimeout(a, 400), !0;
		}
		return !1;
	}, c = () => ({
		lang: t.lang(),
		onTap: s,
		onOpen: t.onOpen,
		onLocked: () => void r.allow?.().then((e) => e && a()),
		canChange: r.canChange,
		onUnlock: r.unlock,
		lockedWords: r.words
	}), l = null, u = () => {
		let e = l;
		l = null, e?.();
	}, d = () => void v();
	function f(e, t) {
		for (let n of t) {
			let t = document.createElement("button");
			t.type = "button", t.className = "cp-tile", n.image && t.append(Object.assign(document.createElement("img"), {
				className: "cp-img",
				alt: "",
				src: n.image
			})), t.append(Object.assign(document.createElement("span"), {
				className: "cp-name",
				textContent: n.label
			})), t.addEventListener("click", () => n.open()), e?.append(t);
		}
	}
	async function p(t, i, a, o = d, s = []) {
		if (r.locked && r.tryCode) {
			if (await r.ready?.(), !r.locked()) return !0;
			let c = {
				...Ji,
				...r.codeWords?.() ?? {}
			}, l = document.createElement("div");
			l.className = "cp-page cp-code";
			let u = document.createElement("form"), d = Object.assign(document.createElement("h2"), { textContent: `🔒 ${c.title}` }), p = Object.assign(document.createElement("p"), {
				className: "hint",
				textContent: c.hint
			}), m = Object.assign(document.createElement("input"), {
				type: "password",
				required: !0,
				autocomplete: "current-password"
			});
			m.setAttribute("aria-label", c.title);
			let h = document.createElement("label");
			h.className = "cp-check";
			let g = Object.assign(document.createElement("input"), { type: "checkbox" }), _ = document.createElement("span");
			_.append(c.keep, Object.assign(document.createElement("small"), {
				className: "hint",
				textContent: c.keepHint
			})), h.append(g, _), h.hidden = !c.keep;
			let v = Object.assign(document.createElement("p"), {
				className: "cp-msg bad",
				hidden: !0,
				textContent: c.wrong
			}), y = Object.assign(document.createElement("button"), {
				type: "submit",
				textContent: c.unlock
			});
			if (u.append(d, p, m, h, v, y), u.addEventListener("submit", async (e) => {
				e.preventDefault(), y.disabled = !0;
				let t = await r.tryCode(m.value, g.checked).catch(() => !1);
				y.disabled = !1, t ? a() : (v.hidden = !1, m.select());
			}), l.append(u), s.length) {
				let e = document.createElement("div");
				e.className = "cp-menu cp-pinned cp-open";
				let t = document.createElement("div");
				t.className = "cp-tiles cp-open-tiles", f(t, s), e.append(t), l.append(e);
			}
			let b = n();
			return e.showPage(l, {
				id: t,
				title: i,
				closeLabel: b.close,
				backLabel: b.back,
				...o ? { onBack: o } : {}
			}), setTimeout(() => m.focus(), 50), !1;
		}
		return !r.allow || r.allow();
	}
	async function m(a, s, l, u = null, f, h = d) {
		if (l.length && r.locked && !await p(a, s, () => void m(a, s, l, u, f, h), h)) return;
		let g = document.createElement("div");
		g.className = "cp-pages", o(), await r.ready?.();
		for (let e of l) {
			let n = await ui(t.panel, e.id, {
				...c(),
				only: e.only
			}).catch((t) => (console.warn("[gui-web] panel page", e.id, t), !1));
			n && (i.push(n), g.append(n.el));
		}
		if (u && g.append(u), !s) {
			let e = g.querySelector("h1");
			s = e?.textContent ?? "", e?.remove();
		}
		if (!s && l[0]) {
			let [e, n] = await Promise.all([t.panel.nav().catch(() => null), t.panel.strings(t.lang()).catch(() => ({}))]), r = e?.pages.find((e) => e.id === l[0].id);
			s = r?.key && n[r.key] || r?.label || "";
		}
		let _ = n();
		e.showPage(g, {
			id: a,
			title: s,
			closeLabel: _.close,
			...h ? {
				backLabel: _.back,
				onBack: h
			} : {},
			onClose: () => {
				o(), f?.();
			}
		});
	}
	async function h(i, a, s) {
		if (!t.openFrame && !t.frameInPage || r.locked && r.tryCode && !await p(`frame:${i}`, a, () => void h(i, a, s), s) || (t.frameInPage || e.closePage(), !(r.tryCode || !r.allow || await r.allow()))) return;
		if (!t.frameInPage) return void t.openFrame(i);
		o();
		let c = document.createElement("div");
		c.className = "cp-frame";
		let l = document.createElement("iframe");
		l.title = a;
		let u = t.frameUrl ? t.frameUrl(i) : t.panel.url(i);
		l.src = `${u}${u.includes("?") ? "&" : "?"}bare=1`, c.append(l);
		let d = n();
		e.showPage(c, {
			id: `frame:${i}`,
			title: a,
			closeLabel: d.close,
			backLabel: d.back,
			onBack: s,
			onClose: o
		});
	}
	async function g(a, s = d) {
		if (r.locked && r.tryCode && !await p(`panel:${a.id}`, a.label || "", () => void g(a, s), s)) return;
		let l = await ui(t.panel, a.id, c()).catch(() => !1);
		if (!l) {
			let e = await t.panel.strings(t.lang()).catch(() => ({}));
			h(String(a.path || a.id).replace(/^\//, ""), a.key && e[a.key] || a.label || a.id, s);
			return;
		}
		o(), i = [l];
		let u = await t.panel.strings(t.lang()).catch(() => ({})), f = n();
		e.showPage(l.el, {
			id: `panel:${a.id}`,
			title: a.key && u[a.key] || a.label || "",
			closeLabel: f.close,
			backLabel: f.back,
			onBack: s,
			onClose: o
		});
	}
	async function _() {
		if (!await p("panel", n().all, () => void _())) return !0;
		o();
		let r = n(), i = t.openFrame || t.frameInPage ? {
			label: r.panel,
			image: t.panelImage ?? t.allImage,
			onOpen: () => void h("", r.panel, () => void _())
		} : void 0, a = await ii(t.panel, {
			lang: t.lang(),
			favourites: !1,
			wholePanel: i,
			leaveOut: t.leaveOut,
			onOpen: (e) => void g(e, () => void _())
		}).catch((e) => (console.warn("[gui-web] panel menu", e), null));
		if (!a) return !1;
		let s = n();
		return e.showPage(a, {
			id: "panel",
			title: s.all,
			closeLabel: s.close,
			backLabel: s.back,
			onBack: d
		}), !0;
	}
	async function v() {
		if (u(), r.locked && r.tryCode && !await p("settings", n().settings, () => void v(), null, t.openTiles?.() ?? [])) return !0;
		o(), t.beforeOpen?.();
		let i = n(), a = /* @__PURE__ */ new Map(), s = await ci(t.panel, {
			lang: t.lang(),
			max: t.max ?? 8,
			look: (e) => {
				let n = t.tile?.(e) ?? null;
				return n && a.set(e.id, n), n;
			},
			all: {
				label: i.all,
				image: t.allImage,
				onOpen: () => void _()
			},
			onOpen: (e) => a.get(e.id)?.open ? a.get(e.id).open() : void g(e)
		}).catch((e) => (console.warn("[gui-web] settings", e), null));
		if (!s) return !1;
		f(s.querySelector(".cp-tiles"), t.extraTiles?.() ?? []);
		let c = document.createElement("div");
		c.className = "cp-pages cp-settings", u();
		let d = t.around?.() ?? {};
		return l = d.closed ?? null, c.append(...d.top ?? [], s, ...d.bottom ?? []), e.showPage(c, {
			id: "settings",
			title: i.settings,
			closeLabel: i.close,
			onClose: u
		}), !0;
	}
	function y(e, t) {
		if (!e) return null;
		if (e === "settings") return () => void b();
		if (e === "menu") return () => void _();
		let n = /^pages?:(.+)$/.exec(e);
		if (n) {
			let e = n[1].split(/[,+]/).map((e) => e.trim()).filter(Boolean);
			return () => void m(`corner:${e.join(",")}`, t, e.map((e) => ({ id: e })), null, void 0, null);
		}
		return console.warn("[gui-web] a corner opens", e, "– not something the shell knows"), null;
	}
	let b = v;
	function x(n, r = {}) {
		return Gi(e, n, {
			lang: t.lang(),
			...r,
			open: (e, t) => y(e, t)
		});
	}
	async function S(e) {
		let r = await t.panel.guide?.().catch(() => null);
		if (!r || !Array.isArray(r.steps) || !r.steps.length || r.steps.some((e) => !e.page) && !await t.panel.page("setup", t.lang()).then(() => !0, () => !1)) return !1;
		let i = r.steps.map((e) => e.page ? { id: e.id } : {
			id: "setup",
			only: (t) => (Yr(t.heading) ?? "").replace(/\.job$/, "") === `setup.d.${e.id}`
		});
		return await m("setup", e || n().setup, i), !0;
	}
	function C() {
		return r.setCode ? new Promise((t) => {
			let i = {
				...Ji,
				...r.codeWords?.() ?? {}
			}, a = document.createElement("div");
			a.className = "cp-page cp-code";
			let o = document.createElement("form"), s = () => Object.assign(document.createElement("input"), {
				type: "password",
				required: !0,
				autocomplete: "new-password"
			}), c = s(), l = s();
			c.setAttribute("aria-label", i.newTitle), l.setAttribute("aria-label", i.repeat);
			let u = (e, t) => {
				let n = document.createElement("label");
				return n.append(Object.assign(document.createElement("span"), { textContent: e }), t), n;
			}, d = document.createElement("label");
			d.className = "cp-check";
			let f = Object.assign(document.createElement("input"), { type: "checkbox" }), p = document.createElement("span");
			p.append(i.keep, Object.assign(document.createElement("small"), {
				className: "hint",
				textContent: i.keepHint
			})), d.append(f, p), d.hidden = !i.keep;
			let m = Object.assign(document.createElement("p"), {
				className: "cp-msg bad",
				hidden: !0
			}), h = Object.assign(document.createElement("button"), {
				type: "submit",
				textContent: i.set
			});
			o.append(Object.assign(document.createElement("h2"), { textContent: `🔒 ${i.newTitle}` }), Object.assign(document.createElement("p"), {
				className: "hint",
				textContent: i.newHint
			}), u(i.newTitle, c), u(i.repeat, l), d, m, h), o.addEventListener("submit", async (n) => {
				if (n.preventDefault(), c.value !== l.value) {
					m.textContent = i.differ, m.hidden = !1;
					return;
				}
				h.disabled = !0;
				let a = await r.setCode(c.value, f.checked).catch((e) => String(e?.message ?? e));
				h.disabled = !1, a === !0 ? (t(!0), e.closePage()) : (m.textContent = typeof a == "string" && a ? a : i.wrong, m.hidden = !1);
			}), a.append(o);
			let g = n();
			e.showPage(a, {
				id: "code",
				title: i.newTitle,
				closeLabel: g.close,
				onClose: () => t(!1)
			}), setTimeout(() => c.focus(), 50);
		}) : Promise.resolve(!1);
	}
	function w(e) {
		return !r.locked || !r.tryCode ? Promise.resolve(!0) : new Promise((t) => {
			let n = {
				...Ji,
				...r.codeWords?.() ?? {}
			};
			p("unlock", e ?? n.title, () => t(!0), null).then((e) => e && t(!0));
		});
	}
	return {
		open: v,
		menu: _,
		show: m,
		page: g,
		redraw: a,
		corners: x,
		guide: S,
		newCode: C,
		unlock: w
	};
}
// src/lib.ts
async function Zi(e, t = "emkay") {
	let n = new it();
	return new at(e, n, await dt(t)), {
		express: (e, t) => n.express(e, t),
		controller: n
	};
}
export { Li as CHIP_WORDS, rr as COLOURWAYS, me as FACE_FORMAT, it as FaceController, at as FaceView, Xn as Gui1Client, Di as LISTEN_ICONS, Or as LegacyBridge, Er as LegacyState, Jt as PAGE_FORMAT, qr as PANEL_WORDS, jr as PanelError, wi as Questions, Lt as SKILL_PAGES, Mn as SLOTS, Pn as Shell, kr as SocketChannel, jn as SpeechPage, qn as WebSocketTransport, gr as applyBrand, fr as buildFace, st as bundledFaces, _i as byLine, rn as checkPage, Ri as chipLang, zi as chipWords, Hi as cornerNames, bi as createHappenedChip, Fi as createListenChip, Xi as createSettings, ii as drawPanelMenu, Xr as drawPanelPage, ci as drawPinnedMenu, Zi as faceOnly, lr as faceParts, Ti as happenedPage, Mr as httpPanel, Mi as iconOf, Pr as installPackage, Ai as isHomeHost, Yr as labelKey, Ar as legacyOverNetwork, dt as loadFace, ai as menuOf, ur as mergeSpec, _r as mount, Gi as mountCorners, di as mountPages, ui as openPanelPage, on as pageTemplate, sn as pagesOverHttp, Ui as parseCorners, Ni as partLabel, Pi as partOf, li as pinnedOf, Vi as registerCorner, jt as registerSkillPage, an as renderPage, Ce as resolveFace, dn as setMapTiles, mi as skillName, d as specName, gi as summarize, Tr as templateOf, ji as whereOf, Ii as wherePage };
