// src/status.ts
var e = {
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
}, t = {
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
}, n = (n) => e[t[n] ?? n], r = 4e3, i = 4, a = 1e3, o = 2e4, s = 20, c = class {
	face;
	onChange;
	shown = !1;
	timer;
	steps = [];
	constructor(e, t) {
		this.face = e, this.onChange = t;
	}
	get mode() {
		return this.face.mode;
	}
	handle(e, t) {
		let o = n(e), s = this.face.mode;
		switch ((o === "listenStart" || o === "thinkStart" || o === "stopped" || o === "expression") && this.stopSteps(), o) {
			case "expression":
				Array.isArray(t.steps) ? this.playSteps(t.steps) : typeof t.name == "string" && this.face.express(t.name, typeof t.seconds == "number" ? t.seconds : void 0);
				break;
			case "listenStart":
				this.show("listening"), this.face.widen();
				break;
			case "listenEnd":
				s === "listening" && this.show("thinking");
				break;
			case "thinkStart":
				s !== "speaking" && this.show("thinking");
				break;
			case "thinkEnd":
				s === "thinking" && this.settle(r);
				break;
			case "stopped":
				(s === "speaking" || s === "thinking") && this.settle(r);
				break;
			case "unmatched":
				s === "thinking" && this.settle(r), this.face.express("sad", i);
				break;
			case "failed":
				(s === "listening" || s === "thinking") && this.settle(r);
				break;
			case "speakStart":
				this.show("speaking");
				break;
			case "speakEnd":
				this.settle(a);
				break;
			case "visemes":
				this.shown && this.face.playVisemes(Array.isArray(t.visemes) ? t.visemes : null);
				break;
			case "dark":
				this.face.dark = t.dark !== !1, this.onChange();
				break;
			case "sleep":
			case "awoken": this.face.sleeping = o === "sleep", this.onChange();
		}
	}
	playSteps(e) {
		let t = 0;
		for (let n of e.slice(0, s)) {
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
		this.face.setMode(e), this.shown = !0, clearTimeout(this.timer), (e === "listening" || e === "thinking") && (this.timer = setTimeout(() => this.hide(), o)), this.onChange();
	}
	settle(e) {
		this.face.setMode("rest"), clearTimeout(this.timer), this.timer = setTimeout(() => this.hide(), e), this.onChange();
	}
	hide() {
		this.shown = !1, this.face.setMode("rest"), this.onChange();
	}
}, l = {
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
function u(e, t, n, r) {
	let i = Math.abs(t) / e.w, a = Math.max(0, 1 - i * i) ** +e.round;
	return 50 + r * n * a - e.smile * i * i;
}
function d(e) {
	let t = l[e] ?? l[4], n = Array.from({ length: 9 }, (e, n) => -t.w * Math.cos(Math.PI * n / 8)), r = n.map((e) => [100 + e, u(t, e, t.up, -1)]), i = n.slice(1, -1).reverse().map((e) => [100 + e, u(t, e, t.down, 1)]);
	return [...r, ...i];
}
var f = Object.fromEntries(Object.keys(l).map((e) => [e, d(+e)])), p = (e, t, n) => e.map(([e, r], i) => [e + (t[i][0] - e) * n, r + (t[i][1] - r) * n]);
function m(e, t) {
	let n = t.length, r = (e) => t[(e + n) % n];
	e.moveTo(t[0][0], t[0][1]);
	for (let t = 0; t < n; t++) {
		let n = r(t - 1), i = r(t), a = r(t + 1), o = r(t + 2);
		e.bezierCurveTo(i[0] + (a[0] - n[0]) / 6, i[1] + (a[1] - n[1]) / 6, a[0] - (o[0] - i[0]) / 6, a[1] - (o[1] - i[1]) / 6, a[0], a[1]);
	}
	e.closePath();
}
function h(e, t) {
	if (t < 0) return null;
	for (let n of e) if (Array.isArray(n) && t < Number(n[1])) {
		let e = parseInt(String(n[0]), 10);
		return e in l ? e : 4;
	}
	return null;
}
// src/face/sheet.ts
var g = 11.7, _ = 21.9, v = 64.8, y = 135.2, b = 82, x = 100, S = 137.5, C = 11.7, w = "#ff4b4b";
function T(e, t) {
	if (t.length < 2 || t[1].x <= t[0].x) return !1;
	let n = (t[1].x - t[0].x) / 70.39999999999999;
	return e.translate(t[0].x - v * n, t[0].y - b * n), e.scale(n, n), !0;
}
function E(e, t, n, r = g) {
	e.save(), e.strokeStyle = n, e.lineWidth = r, e.lineCap = "round", e.lineJoin = "round", e.stroke(new Path2D(t)), e.restore();
}
function D(e, t, n) {
	e.fillStyle = n, e.fill(new Path2D(t));
}
function O(e, t, n, r, i = {}) {
	let a = i.r ?? _;
	e.save(), e.translate(n + (i.dx ?? 0), r + (i.dy ?? 0)), e.scale(i.s ?? 1, (i.s ?? 1) * (i.open ?? 1)), e.lineWidth = g, e.lineCap = "round", e.strokeStyle = t.eyeDim, e.beginPath(), e.arc(0, 0, a, 0, Math.PI * 2), e.stroke(), e.rotate((i.rot ?? 0) * Math.PI / 180), e.strokeStyle = i.arc ?? t.eye, e.beginPath(), e.arc(0, 0, a, Math.PI, Math.PI * 2), e.stroke(), e.restore();
}
var k = (e, t, n = {}) => {
	O(e, t, v, b, n), O(e, t, y, b, n);
}, A = (e, t, n, r) => E(e, `M${n - 22} ${r + 8}Q${n} ${r - 26} ${n + 22} ${r + 8}`, t.eye), j = (e, t, n, r, i) => E(e, i ? `M${n - 14} ${r - 15}L${n + 12} ${r}L${n - 14} ${r + 15}` : `M${n + 14} ${r - 15}L${n - 12} ${r}L${n + 14} ${r + 15}`, t.eye);
function ee(e, t, n, r) {
	let i = "";
	for (let e = 0; e < 60; e++) {
		let t = e / 59 * 1.9 * 2 * Math.PI, a = 2 + 22 * e / 59;
		i += `${e ? "L" : "M"}${n + a * Math.cos(t)} ${r + a * Math.sin(t)}`;
	}
	E(e, i, t.eye, 8);
}
function M(e, t, n, r, i) {
	O(e, t, n, r, { r: i }), D(e, `M${n + 3.6} ${r}A3.6 3.6 0 1 0 ${n - 3.6} ${r}A3.6 3.6 0 1 0 ${n + 3.6} ${r}Z`, t.eye);
}
function te(e, t, n, r) {
	O(e, t, n, r, { arc: w }), E(e, `M${n} ${r - 9}L${n} ${r + 9}`, w, 6);
}
var ne = (e, t, n = 54.7, r = 39, i = S, a = x) => E(e, `M${a - n / 2} ${i}Q${a} ${i + r} ${a + n / 2} ${i}`, t.mouth, C), N = (e, t, n = 30, r = 0, i = 141.5, a = x) => E(e, `M${a - n / 2} ${i + r}L${a + n / 2} ${i - r}`, t.mouth, C), re = (e, t, n = 46, r = 36, i = 133.5) => E(e, `M${x - n / 2} ${i}Q${x} ${i + r} ${x + n / 2} ${i}Z`, t.mouth, 10.7), ie = (e, t, n, r, i) => E(e, `M${x + n} ${i}A${n} ${r} 0 1 0 ${x - n} ${i}A${n} ${r} 0 1 0 ${x + n} ${i}Z`, t.mouth, 10.7);
function ae(e, t, n = 40, r = 143.5, i = 4) {
	let a = n / 4, o = `M${x - n / 2} ${r}`;
	for (let e = 0; e < 4; e++) {
		let t = x - n / 2 + e * a;
		o += `Q${t + a / 2} ${r + (e % 2 ? i : -i)} ${t + a} ${r}`;
	}
	E(e, o, t.mouth, 9.7);
}
function oe(e, t, n = 40, r = 143.5) {
	let i = "";
	for (let e = 0; e < 6; e++) i += `${e ? "L" : "M"}${x - n / 2 + e * n / 5} ${r + (e % 2 ? 5 : -5)}`;
	E(e, i, t.mouth, 9.7);
}
function se(e, t, n, r, i, a, o) {
	let s = x - n / 2, c = x + n / 2, l = i + a, u = i - a;
	E(e, `M${s} ${l}L${c} ${u}Q${x} ${i + r * 2} ${s} ${l}Z`, t.mouth, 10.7);
	let d = (e) => l + (u - l) * (e - s) / n, f = (e) => r * (1 - ((e - x) / (n / 2)) ** 2);
	if (o) {
		let r = "";
		for (let e = 0; e <= 6; e++) {
			let t = s + 14 + e * (n - 28) / 6;
			r += `${e ? "L" : "M"}${t} ${d(t) + (e % 2 ? f(t) * .7 : 0)}`;
		}
		E(e, r, t.mouth, 7.699999999999999);
	} else for (let r = 1; r <= 3; r++) {
		let a = s + r * n / 4;
		E(e, `M${a} ${d(a)}L${a} ${i + f(a) - 4}`, t.mouth, 7.699999999999999);
	}
}
var ce = {
	surprised: {
		eyes: (e, t) => k(e, t, { s: 1.14 }),
		mouth: (e, t) => ie(e, t, 8, 8, 145.5)
	},
	laughing: {
		eyes: (e, t) => (j(e, t, v, 84, !0), j(e, t, y, 84, !1)),
		mouth: (e, t) => re(e, t, 52, 42, 131.5)
	},
	proud: {
		eyes: (e, t) => (A(e, t, v, 88), A(e, t, y, 88)),
		mouth: (e, t) => re(e, t)
	},
	wink: {
		eyes: (e, t) => (O(e, t, v, b), A(e, t, y, 88)),
		mouth: (e, t) => ne(e, t, 56, 44, 135.5)
	},
	singing: {
		eyes: (e, t) => (A(e, t, v, 88), A(e, t, y, 88)),
		mouth: (e, t) => ie(e, t, 9, 9, 143.5),
		props: (e, t) => {
			E(e, "M150 150V118l16 6", t.accent, 5), e.save(), e.fillStyle = t.accent, e.beginPath(), e.ellipse(144, 150, 7, 5.5, 0, 0, Math.PI * 2), e.fill(), e.restore();
		}
	},
	loving: {
		eyes: (e, t) => k(e, t),
		mouth: (e, t) => ne(e, t, 56, 44, 135.5),
		props: (e, t) => D(e, "M160 134C146 124 150 114 160 121C170 114 174 124 160 134Z", t.accent)
	},
	almost: {
		eyes: (e, t) => k(e, t, {
			dx: 6,
			rot: 18
		}),
		mouth: (e, t) => ae(e, t, 32, 141.5, 3)
	},
	pondering: {
		eyes: (e, t) => k(e, t, {
			dx: -8,
			dy: -8,
			rot: -30
		}),
		mouth: (e, t) => N(e, t, 18, 0, 143.5, 112)
	},
	working: {
		eyes: (e, t) => k(e, t, {
			dy: 6,
			open: .6
		}),
		mouth: (e, t) => N(e, t, 26, 0, 139.5),
		props: (e, t) => {
			D(e, "M79 166H121A3 3 0 0 1 121 172H79A3 3 0 0 1 79 166Z", "#24303d"), D(e, "M79 166H103A3 3 0 0 1 103 172H79A3 3 0 0 1 79 166Z", t.accent);
		}
	},
	panting: {
		eyes: (e, t) => (O(e, t, v, 86, { open: .55 }), O(e, t, y, 86, { open: .55 })),
		mouth: (e, t) => ie(e, t, 14, 10, 143.5),
		props: (e, t) => D(e, "M166 92Q175 106 173 110A7.5 7.5 0 0 1 159 110Q157 106 166 92Z", t.accent)
	},
	"eye-roll": {
		eyes: (e, t) => k(e, t, {
			dy: -12,
			rot: -35,
			open: .9
		}),
		mouth: (e, t) => N(e, t, 28, 3, 141.5)
	},
	"cross-eyed": {
		eyes: (e, t) => (O(e, t, 70.8, b, { rot: 40 }), O(e, t, 129.2, b, { rot: -40 })),
		mouth: (e, t) => ae(e, t)
	},
	dizzy: {
		eyes: (e, t) => (ee(e, t, v, b), ee(e, t, y, b)),
		mouth: (e, t) => ae(e, t, 40, 145.5, 5)
	},
	confused: {
		eyes: (e, t) => (O(e, t, v, b, { s: .86 }), O(e, t, y, 79, { s: 1.12 })),
		mouth: (e, t) => oe(e, t)
	},
	crazy: {
		eyes: (e, t) => (M(e, t, 66.8, 88, 15), M(e, t, 133.2, 78, 25)),
		mouth: (e, t) => se(e, t, 96, 30, 135.5, 5, !1)
	},
	evil: {
		eyes: (e, t) => (te(e, t, v, 78), te(e, t, y, 78)),
		mouth: (e, t) => se(e, t, 96, 30, 135.5, 0, !0)
	}
}, le = "ovos-face/1", ue = "ovos-face-asset", de = {
	eye: "#F5F5F5",
	eyeDim: "#6D6D6D",
	mouth: "#FFFFFF",
	accent: "#1E9BFF",
	led: "#70656A",
	matrix: "#E1F3FF",
	matrixGlow: "#ADDEFB"
}, fe = /* @__PURE__ */ new Map(), pe = /* @__PURE__ */ new Map(), me = /* @__PURE__ */ new Map(), P = {
	eyes: (e, t) => void fe.set(e, t),
	mouth: (e, t) => void pe.set(e, t),
	backdrop: (e, t) => void me.set(e, t),
	visemes: {
		CX: 100,
		CY: 50,
		tracePath: m
	}
}, he = () => ({
	eyes: [...fe.keys()],
	mouth: [...pe.keys()]
}), ge = (e) => typeof e == "string" ? { style: e } : e, F = class extends Error {}, _e = (e) => typeof e == "number" && Number.isFinite(e);
function ve(e, t) {
	let n = e;
	if (!n || !Array.isArray(n.eyes) || n.eyes.length < 1 || !n.mouth) throw new F(`${t} needs eyes and a mouth`);
	for (let e of n.eyes) if (!_e(e?.x) || !_e(e?.y) || !_e(e?.r)) throw new F(`${t}: an eye needs x, y and r`);
	if (!_e(n.mouth.x) || !_e(n.mouth.y) || !_e(n.mouth.w)) throw new F(`${t}: the mouth needs x, y and w`);
	return n;
}
function I(e, t = "") {
	if (e?.format !== "ovos-face/1") throw new F(`format must be ${le}`);
	if (typeof e.name != "string" || !/^[a-z0-9][a-z0-9_-]*$/.test(e.name)) throw new F("name must be lower case letters, digits, - or _");
	let n = ge(e.eyes), r = ge(e.mouth), i = fe.get(n.style), a = pe.get(r.style);
	if (!i) throw new F(`no eye style ${n.style}`);
	if (!a) throw new F(`no mouth style ${r.style}`);
	let o;
	if (e.backdrop) {
		let t = me.get(e.backdrop.style);
		if (!t) throw new F(`no backdrop ${e.backdrop.style}`);
		o = {
			style: t,
			options: e.backdrop
		};
	}
	let s = ve(e.layout?.full, "layout.full"), c = e.layout.compact ? ve(e.layout.compact, "layout.compact") : s, l = e.badge ?? {
		shape: "circle",
		radius: 363
	};
	if (l.shape !== "circle" && l.shape !== "rounded") throw new F("badge.shape must be circle or rounded");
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
			...de,
			...e.palette
		},
		baseUrl: t
	};
}
function ye(e) {
	let t = new Path2D(), { centre: n, radius: r, corner: i } = e.badge;
	return t.roundRect(n[0] - r, n[1] - r, 2 * r, 2 * r, i), t;
}
function L(e, t, n) {
	let r = n.compact ? t.layout.compact : t.layout.full;
	t.backdrop && !n.compact && t.backdrop.style.paint(e, n, t.backdrop.options, t.baseUrl), t.eyes.style.paint(e, r.eyes, n, t.eyes.options), n.asleep ? be(e, r.mouth, n) : t.mouth.style.paint(e, r.mouth, n, t.mouth.options);
}
function be(e, t, n) {
	let r = t.w * .16;
	e.save(), e.fillStyle = n.palette.mouth, e.textAlign = "center", e.textBaseline = "middle";
	for (let i = 0; i < 3; i++) {
		let a = (n.elapsed / 3.6 + i / 3) % 1, o = r * (.7 + .5 * a);
		e.globalAlpha = Math.sin(Math.PI * a), e.font = `700 ${o}px system-ui, sans-serif`, e.fillText("Z", t.x - t.w * .12 + t.w * .32 * a, t.y + r * .4 - r * 2.2 * a);
	}
	e.restore();
}
var xe = (e, t) => !!(e.eyes.style.moves?.(t) || e.mouth.style.moves?.(t));
P.eyes("lens", {
	paint(e, t, n, r) {
		let i = r.expressive === !0, a = i && n.sheet ? ce[n.sheet] : void 0;
		if (a) {
			if (e.save(), T(e, t)) {
				a.eyes(e, n.palette), R(n) && (a.mouth?.(e, n.palette), a.props?.(e, n.palette)), e.restore();
				return;
			}
			e.restore();
		}
		for (let r of t) {
			let t = r.r * (57 / 71), a = r.r * (28 / 71);
			if (e.save(), e.lineWidth = a, e.lineCap = "round", !i) e.translate(r.x, r.y), e.scale(n.eyeScale, n.eyeScale * n.eyeOpen), z(e, t, n, Math.PI, Math.PI), e.restore();
			else {
				if (e.translate(r.x + n.look[0] * r.r, r.y + n.look[1] * r.r), e.scale(n.eyeScale, n.eyeScale), n.happy < 1) {
					e.globalAlpha = 1 - n.happy;
					let r = -t - a + n.lid * (t * 1.3 + a);
					if (n.lid > .02 && (e.save(), e.beginPath(), e.rect(-t - a, r, 2 * (t + a), 2 * (t + a)), e.clip()), n.lid > .15 ? z(e, t, n, 0, 0) : n.glint === null ? z(e, t, n, Math.PI, Math.PI) : z(e, t, n, n.glint, Math.PI / 2), n.lid > .02) {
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
var R = (e) => !!(e.sheet && ce[e.sheet]?.mouth && e.mode !== "speaking" && e.mode !== "listening");
function z(e, t, n, r, i) {
	e.strokeStyle = n.palette.eyeDim, e.beginPath(), e.arc(0, 0, t, 0, Math.PI * 2), e.stroke(), i && (e.strokeStyle = n.palette.eye, e.beginPath(), e.arc(0, 0, t, r, r + i), e.stroke());
}
function Se(e, t, n) {
	e.fillStyle = n;
	for (let n = 0; n < 7; n++) {
		let r = n % 3 == 0 ? .6 : n % 2 == 0 ? .3 : 0, i = 24 * (1 + .6 * -Math.cos((t + r) / .9 * 2 * Math.PI));
		e.beginPath(), e.roundRect(64 + n * 12 - 3, 50 - i / 2, 6, i, 3), e.fill();
	}
}
P.mouth("outline", {
	paint(e, t, n, r) {
		let i = t.w / 200;
		if (e.save(), e.translate(t.x - 100 * i, t.y - 50 * i), e.scale(i, i), !R(n)) {
			if (n.mode === "listening") Se(e, n.elapsed, n.palette.accent);
			else {
				let t = Number(r.lift ?? 0) + (n.mode === "speaking" ? 0 : 12 * n.happy), i = n.mode === "speaking" ? 0 : n.frown ?? 0, a = t * (1 - Math.min(1, i * 2)) - 26 * Math.max(0, i * 2 - 1), o = a ? n.lips.map(([e, t]) => [e, t - a * ((e - 100) / 56) ** 2]) : n.lips;
				e.lineWidth = Number(r.stroke ?? 24 / (178 / 112)), e.lineCap = "round", e.lineJoin = "round", e.strokeStyle = n.palette.mouth, e.beginPath(), m(e, o), e.stroke();
			}
		}
		e.restore();
	},
	moves: (e) => e === "listening"
});
var Ce = /* @__PURE__ */ new Map();
P.backdrop("image", { paint(e, t, n, r) {
	let i = new URL(String(n.image), r || location.href).href, a = Ce.get(i);
	a || (a = new Image(), a.onload = () => document.dispatchEvent(new Event(ue)), a.src = i, Ce.set(i, a)), a.complete && a.naturalWidth && e.drawImage(a, Number(n.x ?? 0), Number(n.y ?? 0), Number(n.w ?? 480), Number(n.h ?? 800));
} });
// src/face/face.ts
var we = 45, Te = 120, Ee = 75, De = 160, Oe = 6e3, ke = 240, Ae = 600, je = .08, Me = .62, Ne = 1.18, Pe = 1e3, Fe = 1800, Ie = 2500, Le = 1.4, Re = [-.22, -.32], ze = .85, Be = 2500, Ve = 3e4, He = 3e3, Ue = {
	"look-left": { look: [-.4, 0] },
	"look-right": { look: [.4, 0] },
	"look-up": { look: [0, -.4] },
	"look-down": { look: [0, .35] },
	thinking: { look: Re },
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
}, We = 15e3, Ge = [6e3, 15e3], Ke = 9e4, qe = 3e5;
function Je(e, t) {
	if (e < We) return null;
	let n = e >= qe ? 2 : +(e >= Ke), r = [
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
var Ye = {
	"glance-left": [1200, 2600],
	"glance-right": [1200, 2600],
	"glance-up": [1e3, 2e3],
	"glance-down": [1200, 2400],
	"double-blink": [0, 0],
	yawning: [2200, 2800],
	tired: [5e3, 9e3]
}, Xe = {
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
}, Ze = "rgba(20, 27, 36, 0.92)", Qe = (e, t) => 1 - Math.exp(-e / t), $e = class {
	now;
	mode = "rest";
	sleeping = !1;
	dark = !1;
	restSince;
	blinkUntil = 0;
	wideUntil = 0;
	happyUntil = 0;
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
	blink(e = ke) {
		this.blinkUntil = this.now() + e, this.changed();
	}
	widen(e = Ae) {
		this.wideUntil = this.now() + e, this.changed();
	}
	express(e, t) {
		let n = e, r = this.now(), i = typeof t == "number" && t > 0 ? Math.min(t * 1e3, Ve) : 0;
		e !== "blink" && (this.sheet = null), e in ce && (this.sheet = e, this.sheetUntil = r + (i || He));
		for (let t = 0; t < 5 && !this.draws(e); t++) {
			if (!(e in Xe)) return this.sheet ? n : !1;
			e = Xe[e];
		}
		let a = this.now(), o = typeof t == "number" && t > 0 ? Math.min(t * 1e3, Ve) : 0;
		return e === "rest" ? (this.pose = null, this.happyUntil = this.wideUntil = 0, this.sleeping = !1) : e === "blink" ? this.blink() : e === "surprised" ? this.widen(o || Pe) : e === "waiting" ? (this.mode = "thinking", this.thinkingSince = a - Ie) : e === "sleepy" ? this.sleeping = !0 : e === "happy" ? this.happyUntil = a + (o || Fe) : (this.pose = Ue[e], this.poseUntil = a + (o || Be)), this.changed(), this.sheet ? n : e;
	}
	idle(e = Math.random(), t = Math.random()) {
		let n = this.now();
		if (this.mode !== "rest" || this.sleeping || this.dark || this.endsAt() !== 1e400) return null;
		let r = Je(n - this.restSince, e);
		if (!r) return null;
		if (r === "double-blink") this.blink();
		else {
			let [e, i] = Ye[r];
			this.pose = Ue[r], this.poseUntil = n + e + t * (i - e);
		}
		return this.changed(), r;
	}
	get lookEase() {
		return this.posed?.ease ?? Te;
	}
	get sheetFace() {
		return this.sheet && this.now() < this.sheetUntil ? this.sheet : null;
	}
	draws(e) {
		return e in Ue || [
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
			this.sheetUntil
		].filter((t) => t > e);
		return t.length ? Math.min(...t) : 1e400;
	}
	get posed() {
		return this.pose && this.now() < this.poseUntil ? this.pose : null;
	}
	targetCode() {
		return this.mode === "speaking" ? this.visemes ? h(this.visemes, (this.now() - this.anchor) / 1e3) ?? 4 : 4 : this.posed?.mouth ?? 4;
	}
	get asleep() {
		return (this.dark || this.sleeping) && this.mode === "rest" && !this.posed && !this.sheetFace && this.now() >= this.happyUntil;
	}
	get targetEyeOpen() {
		return this.now() < this.blinkUntil || this.sleeping || this.asleep ? je : this.mode === "thinking" ? Me : 1;
	}
	get targetLid() {
		return this.now() < this.blinkUntil || this.asleep ? 1 : Math.max(this.sleeping ? ze : 0, this.posed?.lid ?? 0);
	}
	get waiting() {
		return this.mode === "thinking" && this.now() - this.thinkingSince >= Ie;
	}
	get targetLook() {
		let e = this.posed?.look;
		return e && this.mode !== "speaking" ? e : this.mode === "thinking" && !this.waiting ? Re : [0, 0];
	}
	get targetFrown() {
		return this.mode === "speaking" ? 0 : this.posed?.frown ?? 0;
	}
	get targetHappy() {
		return +(this.now() < this.happyUntil);
	}
	get targetEyeScale() {
		return this.now() < this.wideUntil ? Ne : 1;
	}
}, et = class {
	canvas;
	controller;
	face;
	lips = f[4];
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
		this.canvas = e, this.controller = t, this.face = n, this.ctx = e.getContext("2d"), t.changed = () => this.sync(), this.scheduleBlink(performance.now()), this.scheduleIdle(performance.now()), new ResizeObserver(() => this.resize()).observe(e), document.addEventListener("visibilitychange", () => this.sync()), document.addEventListener(ue, () => this.draw()), this.motion.addEventListener("change", () => this.sync()), this.resize();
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
		this.nextBlink = e + Oe + Math.random() * 6e3;
	}
	scheduleIdle(e) {
		this.nextIdle = e + Ge[0] + Math.random() * (Ge[1] - Ge[0]);
	}
	tick(e) {
		this.raf = 0;
		let t = e - this.last;
		this.last = e;
		let n = this.controller;
		if (!this.still) {
			e >= this.nextBlink && (n.blink(), this.scheduleBlink(e)), e >= this.nextIdle && (this.idleLife && n.idle() === "double-blink" && (this.nextBlink = e + ke + 160), this.scheduleIdle(e)), this.lips = p(this.lips, f[n.targetCode()], Qe(t, we)), this.eyeOpen += (n.targetEyeOpen - this.eyeOpen) * Qe(t, Te), this.eyeScale += (n.targetEyeScale - this.eyeScale) * Qe(t, Te);
			let r = Qe(t, n.lookEase);
			this.lid += (n.targetLid - this.lid) * Qe(t, Ee);
			let [i, a] = n.targetLook;
			this.look = [this.look[0] + (i - this.look[0]) * r, this.look[1] + (a - this.look[1]) * r], this.happy += (n.targetHappy - this.happy) * Qe(t, De), this.frown += (n.targetFrown - this.frown) * Qe(t, De);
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
		if (e.mode === "speaking" || xe(this.face, e.mode) || e.mode === "thinking") return !1;
		let [t, n] = e.targetLook, r = f[e.targetCode()], i = (e, t) => Math.abs(e - t) < .002;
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
			lips: f[t],
			elapsed: 0,
			lid: e.asleep ? 1 : e.sleeping ? ze : 0,
			look: e.targetLook,
			glint: null,
			happy: e.targetHappy,
			frown: e.targetFrown,
			sheet: this.sheetFor(),
			asleep: e.asleep
		};
		let a = e.waiting ? -Math.PI / 2 + i / Le % 1 * Math.PI * 2 : null;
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
			e.setTransform(i, 0, 0, i, t.width / 2 - n[0] * i, t.height / 2 - n[1] * i), e.fillStyle = Ze, e.fill(ye(this.face));
		} else {
			let n = this.face.box, r = Math.min(t.width / n.w, t.height / n.h);
			e.setTransform(r, 0, 0, r, t.width / 2 - (n.x + n.w / 2) * r, t.height / 2 - (n.y + n.h / 2) * r);
		}
		L(e, this.face, this.frame());
	}
}, tt = {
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
}, nt = Object.keys(tt);
function rt(e) {
	let t = tt[e];
	return t && "manifest" in t ? I(t.manifest) : null;
}
var it = /* @__PURE__ */ new Set();
function at(e, t) {
	let n = e.default;
	if (!n || typeof n.register != "function" || !n.manifest) throw new F(`${t} is not a face pack`);
	return it.has(t) || (n.register(P), it.add(t)), I(n.manifest, t);
}
async function ot(e, t = {}) {
	let n = tt[e];
	if (n) return "manifest" in n ? I(n.manifest) : at(await n.load(), `bundled:${e}`);
	let r;
	try {
		r = new URL(e, t.base ?? location.href);
	} catch {
		throw new F(`no face called ${e}`);
	}
	if (!/^https?:$/.test(r.protocol)) throw new F("a face pack must come over http(s)");
	if (/\.json$/.test(r.pathname)) {
		let e = await fetch(r);
		if (!e.ok) throw new F(`${r} answered ${e.status}`);
		return I(await e.json(), r.href);
	}
	if (/\.m?js$/.test(r.pathname)) {
		if (![location.origin, ...t.trustedOrigins ?? []].includes(r.origin)) throw new F(`code packs from ${r.origin} are not trusted here`);
		return at(await import(
			/* @vite-ignore */
			r.href
), r.href);
	}
	throw new F(`no face called ${e}`);
}
// src/skills.ts
var B = (e) => e == null ? "" : String(e), V = (e) => e == null || e === "" || e === "None", st = "–";
function H(e) {
	if (V(e)) return null;
	if (typeof e == "number") return Number.isFinite(e) ? e : null;
	let t = String(e).trim(), n = Number(/^-?\d+,\d+$/.test(t) ? t.replace(",", ".") : t);
	return Number.isFinite(n) ? n : null;
}
var ct = (e) => H(e) === null ? st : `${Math.round(H(e))}°`, lt = (e) => H(e) === null ? st : `${Math.round(H(e))}%`, ut = [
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
], dt = (e) => {
	let t = H(e);
	return t !== null && t >= 0 && t < ut.length ? ut[Math.trunc(t)] : "☁️";
}, ft = (e) => J("span", {
	class: "icon",
	"aria-hidden": "true"
}, dt(e)), U = (e, t) => J("li", {}, J("strong", {}, e), J("span", {}, t)), pt = (e) => !V(e.weatherLocation) && J("p", { class: "muted" }, B(e.weatherLocation));
function mt(e) {
	let t = B(e.time_string).trim(), n = B(e.ampm_string).trim(), r = !n && /^(.*?)\s*([AaPp][Mm])$/.exec(t);
	return r ? {
		time: r[1],
		ampm: r[2].toUpperCase()
	} : {
		time: t,
		ampm: n
	};
}
function ht(e) {
	return (t) => {
		let n = e ? [
			U(ct(t.lowTemperature), "low"),
			U(lt(t.chanceOfPrecipitation), "rain"),
			U(lt(t.humidity), "humidity")
		] : [
			U(ct(t.highTemperature), "high"),
			U(ct(t.lowTemperature), "low"),
			U(lt(t.chanceOfPrecipitation), "rain")
		], r = H(t.windSpeed);
		return Z("weather skill", J("h1", {}, B(e ? t.weatherDate : t.currentTimezone)), pt(t), J("div", { class: "now" }, ft(t.weatherCode), J("span", { class: "big" }, ct(e ? t.highTemperature : t.currentTemperature))), J("ul", { class: "chips" }, ...n), r !== null && J("p", { class: "muted" }, [!e && !V(t.humidity) ? `humidity ${lt(t.humidity)}` : "", `wind ${Math.round(r)}`].filter(Boolean).join(" · ")));
	};
}
function gt(e) {
	return (t) => {
		let n = e ? t.hourlyForecast : t.forecast, r = n && typeof n == "object" ? n[e ? "hours" : "all"] : void 0, i = (Array.isArray(r) ? r : []).filter((e) => !!e && typeof e == "object");
		return Z("weather skill", e && !V(t.currentTimezone) && J("h1", {}, B(t.currentTimezone)), pt(t), J("ul", { class: "forecast" }, ...i.map((t) => J("li", {}, J("span", { class: "label" }, B(e ? t.time : t.date)), ft(t.weatherCondition), J("strong", {}, ct(e ? t.temperature : t.highTemperature)), J("span", { class: "muted" }, e ? lt(t.precipitation) : ct(t.lowTemperature))))));
	};
}
function _t(e) {
	let t = /^(?:(\d+)\s+days?,\s*)?(\d+(?::\d+){0,2})$/.exec(B(e).trim());
	if (!t) return null;
	let n = [
		0,
		0,
		0,
		...t[2].split(":").map(Number)
	].slice(-3);
	return Number(t[1] ?? 0) * 86400 + n[0] * 3600 + n[1] * 60 + n[2];
}
function vt(e) {
	return e.addEventListener("error", () => e.replaceWith(J("div", { class: "cover" }, "♪")), { once: !0 }), e;
}
function yt(e) {
	let t = Math.max(0, Math.round(e / 1e3)), n = [
		Math.floor(t / 3600),
		Math.floor(t % 3600 / 60),
		t % 60
	];
	return n[0] ? `${n[0]}:${String(n[1]).padStart(2, "0")}:${String(n[2]).padStart(2, "0")}` : `${n[1]}:${String(n[2]).padStart(2, "0")}`;
}
var bt = (e) => {
	let t = (t) => {
		let n = e.closest(".page");
		n && (n.dataset.hold = t ? "1" : "");
	};
	e.addEventListener("pointerdown", () => t(!0)), e.addEventListener("pointerup", () => t(!1)), e.addEventListener("pointercancel", () => t(!1)), e.addEventListener("change", () => t(!1));
}, xt = {
	shuffle: "<path d=\"M3 7h3.5c2 0 3 1 4.2 3l2.6 4c1.2 2 2.2 3 4.2 3H21M3 17h3.5c2 0 3-1 4-2.5M13.5 9.5c1-1.5 2-2.5 4-2.5H21M18 4l3 3-3 3M18 14l3 3-3 3\"/>",
	repeat: "<path d=\"M4 11V9a2 2 0 0 1 2-2h13M16 4l3 3-3 3M20 13v2a2 2 0 0 1-2 2H5M8 20l-3-3 3-3\"/>",
	quiet: "<path d=\"M4 9h4l5-4v14l-5-4H4z\"/>",
	loud: "<path d=\"M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11\"/>"
}, St = (e, t = "") => {
	let n = J("span", {
		class: "icon",
		"aria-hidden": "true"
	});
	return n.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${xt[e]}</svg>${t ? `<b>${t}</b>` : ""}`, n;
}, Ct = (e, t) => {
	let n = {
		send: t.send,
		fault: () => {}
	}, r = X(e.image, n), i = B(e.status).toLowerCase() === "playing", a = Number(e.length ?? e.duration) || 0, o = Math.min(a, Number(e.position) || 0), s = (e, n, r, i = "flat", a = {}) => J("button", {
		class: i,
		"aria-label": e,
		title: e,
		onclick: () => t.send(r, a)
	}, n), c = !1;
	if (a > 0) {
		let e = J("span", { class: "time" }, yt(o)), n = J("input", {
			type: "range",
			min: "0",
			max: String(a),
			step: "1000",
			value: String(o),
			"aria-label": "Position"
		});
		n.style.setProperty("--done", `${o / a * 100}%`), bt(n), n.addEventListener("input", () => {
			e.textContent = yt(Number(n.value)), n.style.setProperty("--done", `${Number(n.value) / a * 100}%`);
		}), n.addEventListener("change", () => t.send("seek", { seekValue: Number(n.value) })), c = J("div", { class: "seek" }, e, n, J("span", { class: "time" }, yt(a)));
	}
	let l = B(e.loopStatus) || "None", u = e.shuffleStatus === !0, d = J("div", { class: "toggles" }, J("button", {
		class: `flat toggle${u ? " on" : ""}`,
		"aria-pressed": String(u),
		"aria-label": "Shuffle",
		title: "Shuffle",
		onclick: () => t.send("shuffle.toggle")
	}, St("shuffle")), J("button", {
		class: `flat toggle${l === "None" ? "" : " on"}`,
		"aria-pressed": String(l !== "None"),
		"aria-label": `Repeat: ${l}`,
		title: `Repeat: ${l}`,
		onclick: () => t.send("repeat.toggle")
	}, St("repeat", l === "Track" ? "1" : ""))), f = !1;
	if (typeof e.volume == "number") {
		let n = J("input", {
			type: "range",
			min: "0",
			max: "100",
			step: "5",
			value: String(Math.round(e.volume * 100)),
			"aria-label": "Volume"
		});
		n.style.setProperty("--done", `${Math.round(e.volume * 100)}%`), bt(n), n.addEventListener("input", () => n.style.setProperty("--done", `${n.value}%`)), n.addEventListener("change", () => t.send("volume.set", { percent: Number(n.value) / 100 })), f = J("div", { class: "volume" }, St("quiet"), n, St("loud"));
	}
	let p = (Array.isArray(e.playlist) ? e.playlist : []).filter((e) => !!e && typeof e == "object"), m = Number(e.playlistPosition ?? -1), h = p.length > 1 && J("ol", {
		class: "queue",
		"aria-label": "Queue"
	}, ...p.slice(0, 50).map((e, n) => J("li", {
		class: n === m ? "current" : "",
		role: "button",
		tabindex: "0",
		onclick: () => t.send("play", {
			media: e,
			playlist: p
		})
	}, J("span", { class: "n" }, String(n + 1)), J("span", { class: "what" }, J("strong", {}, B(e.title) || "…"), !V(e.artist) && J("small", {}, B(e.artist)))))), g = r && J("div", {
		class: "backdrop",
		"aria-hidden": "true"
	});
	return g && (g.style.backgroundImage = `url("${r.replace(/"/g, "%22")}")`), Z("player", g, J("div", { class: "now" }, r ? vt(J("img", {
		src: r,
		alt: ""
	})) : J("div", { class: "cover" }, "♪"), J("div", { class: "what" }, J("h1", {}, B(e.title) || "Playing"), !V(e.artist) && J("p", {}, B(e.artist)))), c, J("div", { class: "transport" }, s("Previous", "⏮", "previous", e.canPrev === !1 ? "flat dim" : "flat"), s(i ? "Pause" : "Play", i ? "❚❚" : "▶", i ? "pause" : "resume", "round"), s("Next", "⏭", "next", e.canNext === !1 ? "flat dim" : "flat")), J("div", { class: "more" }, d, f), h);
};
function wt(e, t) {
	At[e] = t;
}
var Tt = (e) => ({
	alarmIndex: e.alarmIndex,
	alarmContext: "overview",
	alarmName: e.alarmName
}), Et = (e) => B(e).replace(/\.openvoiceos$/, "").replace(/\.[a-z0-9_-]+$/, "").replace(/^(ovos-skill-|skill-ovos-|skill-)/, "").replace(/[-_]+/g, " ").trim(), Dt = (e) => {
	let t = e && typeof e == "object" ? e.data : void 0;
	return (Array.isArray(t) ? t : []).filter((e) => !!e && typeof e == "object");
};
function Ot(e, t, n, r) {
	let i = {
		send: r.send,
		fault: () => {}
	}, a = X(e.image, i) ?? X(e.source, i), o = H(e.duration) ? `${Math.floor(H(e.duration) / 6e4)}:${String(Math.floor(H(e.duration) / 1e3 % 60)).padStart(2, "0")}` : "";
	return J("li", {
		class: `${t && e.uri === t ? "current" : ""}`,
		role: "button",
		tabindex: "0",
		onclick: () => r.send(n, { playlistData: e })
	}, a ? vt(J("img", {
		src: a,
		alt: ""
	})) : J("div", { class: "cover small" }, "♪"), J("div", {}, J("strong", {}, B(e.track) || "Untitled"), J("span", {}, [Et(e.album), o].filter(Boolean).join(" · "))));
}
var kt = (e, t) => {
	let n = Dt(e.playlistModel), r = new Set(n.map((e) => e.uri)), i = Dt(e.searchModel).filter((e) => !r.has(e.uri)), a = B(e.uri);
	return Z("list ocp", J("h1", {}, n.length ? "Playlist" : "Search results"), J("ul", {}, ...n.map((e) => Ot(e, a, "playlist.play", t)), ...n.length && i.length ? [J("li", { class: "section" }, "Search results")] : [], ...i.map((e) => Ot(e, a, "search.play", t))));
}, At = {
	"ovos-skill-date-time.openvoiceos/time": (e) => {
		let { time: t, ampm: n } = mt(e);
		return Z("clock", J("time", { class: "big" }, t), n && J("p", { class: "ampm" }, n), J("p", {}, B(e.date_string)));
	},
	"ovos-skill-date-time.openvoiceos/date": (e) => Z("clock", J("p", { class: "weekday" }, B(e.weekday_string).replace(/^./, (e) => e.toUpperCase())), J("span", { class: "big" }, B(e.daymonth_string ?? e.date_string)), J("p", { class: "muted" }, B(e.year_string)), !V(e.location_string) && J("p", { class: "muted" }, B(e.location_string))),
	"ovos-skill-weather.openvoiceos/CurrentWeather": ht(!1),
	"ovos-skill-weather.openvoiceos/SingleDay": ht(!0),
	"ovos-skill-weather.openvoiceos/DailyForecast": gt(!1),
	"ovos-skill-weather.openvoiceos/HourlyForecast": gt(!0),
	"ovos-skill-weather.openvoiceos/SunriseSunset": (e) => Z("weather skill", J("h1", {}, B(e.currentTimezone)), pt(e), J("ul", { class: "chips" }, U(V(e.sunrise) ? st : B(e.sunrise), "sunrise 🌅"), U(V(e.sunset) ? st : B(e.sunset), "sunset 🌇"))),
	"ovos-skill-alerts.openvoiceos/Timer": (e, t) => {
		let n = e.activeTimers, r = (Array.isArray(n?.timers) ? n.timers : []).filter((e) => e && typeof e == "object"), i = Date.now();
		return Z("timer", ...r.map((e) => {
			let n = J("time", { class: r.length > 1 ? "mid" : "big" }), a = _t(e.timeDelta);
			return J("div", { class: `alert${e.expired === !0 ? " done" : ""}` }, J("h1", {}, B(e.timerName) || "Timer"), sn(n, () => {
				if (e.expired === !0 || a === null) return void (n.textContent = B(e.timeDelta) || "Time's up");
				let t = Math.max(0, a - Math.floor((Date.now() - i) / 1e3)), r = Math.floor(t / 3600), o = Math.floor(t % 3600 / 60), s = t % 60;
				n.textContent = `${r ? `${r}:${String(o).padStart(2, "0")}` : o}:${String(s).padStart(2, "0")}`;
			}), J("button", {
				class: "flat",
				"aria-label": e.expired === !0 ? "Stop" : "Cancel",
				onclick: () => t.send("ovos.alerts.cancel_timer", { timer: e })
			}, e.expired === !0 ? "■" : "✕"));
		}));
	},
	"ovos-skill-alerts.openvoiceos/AlarmsOverviewCard": (e, t) => {
		let n = (Array.isArray(e.activeAlarms) ? e.activeAlarms : []).filter((e) => e && typeof e == "object");
		return Z("list alarms", J("h1", {}, "Alarms"), J("ul", {}, ...n.map((e) => J("li", { class: e.alarmExpired === !0 ? "done" : "" }, J("div", {}, J("strong", {}, `${B(e.alarmTime)} ${B(e.alarmAmPm)}`.trim()), J("span", {}, [B(e.alarmName) || "Alarm", B(e.alarmRepeatStr)].filter(Boolean).join(" · "))), e.alarmExpired === !0 && J("button", {
			class: "flat",
			"aria-label": "Snooze",
			onclick: () => t.send("ovos.alerts.snooze_alarm", Tt(e))
		}, "💤"), J("button", {
			class: "flat",
			"aria-label": "Cancel",
			onclick: () => t.send("ovos.alerts.cancel_alarm", Tt(e))
		}, "✕")))));
	},
	"ovos-skill-alerts.openvoiceos/ListView": (e) => {
		let t = Array.isArray(e.items) ? e.items : [];
		return Z("list", !V(e.header) && J("h1", {}, B(e.header)), J("ul", {}, ...t.map((e) => e && typeof e == "object" ? J("li", {}, J("div", {}, J("strong", {}, B(e.main)), !V(e.secondary) && J("span", {}, B(e.secondary)))) : J("li", {}, J("div", {}, J("strong", {}, B(e)))))));
	},
	"ovos.common_play/PlayerLoader": Ct,
	"ovos.common_play/OVOSSyncPlayer": Ct,
	"ovos.common_play/SuggestionsView": kt,
	"ovos.common_play/PlaylistView": (e, t) => kt({
		...e,
		playlistModel: e.playlistModel ?? { data: Array.isArray(e.playlist) ? e.playlist : [] }
	}, t),
	"ovos.common_play/Home": (e, t) => {
		let n = (Array.isArray(e.skillCards) ? e.skillCards : []).filter((e) => !!e && typeof e == "object");
		if (n.length) return Z("grid ocp", J("h1", {}, "Media"), J("div", { class: "tiles" }, ...n.slice(0, 6).map((e) => {
			let n = X(e.image, {
				send: t.send,
				fault: () => {}
			});
			return J("figure", {}, n ? J("img", {
				src: n,
				alt: ""
			}) : J("div", { class: "plain" }), J("figcaption", {}, B(e.title) || Et(e.skill_id)));
		})));
		let r = B(e.uri);
		return Z("list ocp", J("h1", {}, "Recent"), J("ul", {}, ...Dt(e.playlistModel).map((e) => Ot(e, r, "playlist.play", t))));
	},
	"ovos.common_play/busy": () => Z("loading", J("div", {
		class: "spinner",
		"aria-hidden": "true"
	}), J("p", {}, "Looking for something to play…"))
}, jt = /^(https?:\/\/|mailto:)/i;
function W(e, t) {
	let n = [], r = "", i = () => {
		r && n.push(r), r = "";
	}, a = 0;
	for (; a < e.length;) {
		let o = e[a], s = e.slice(a), c;
		if (o === "\\" && a + 1 < e.length && /[\\`*_[\]()#!|>~-]/.test(e[a + 1])) r += e[a + 1], a += 2;
		else if (o === "`" && (c = /^(`+)([\s\S]*?[^`])\1(?!`)/.exec(s))) i(), n.push(J("code", {}, c[2].trim() || c[2])), a += c[0].length;
		else if (o === "!" && (c = /^!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/.exec(s))) {
			i();
			let e = X(c[2], t, "a picture in the markdown");
			n.push(e ? J("img", {
				src: e,
				alt: c[1]
			}) : c[1]), a += c[0].length;
		} else if (o === "[" && (c = /^\[((?:[^\]\\]|\\.)*)\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/.exec(s))) {
			i();
			let e = W(c[1], t);
			n.push(jt.test(c[2]) ? J("a", {
				href: c[2],
				target: "_blank",
				rel: "noopener noreferrer"
			}, ...e) : J("span", {}, ...e)), a += c[0].length;
		} else (o === "*" || o === "_") && (c = (o === "*" ? /^\*\*(?=\S)([\s\S]*?\S)\*\*/ : /^__(?=\S)([\s\S]*?\S)__(?!\w)/).exec(s)) ? (i(), n.push(J("strong", {}, ...W(c[1], t))), a += c[0].length) : (o === "*" || o === "_") && (o === "*" || !/\w/.test(e[a - 1] ?? "")) && (c = (o === "*" ? /^\*(?=\S)([\s\S]*?\S)\*/ : /^_(?=\S)([\s\S]*?\S)_(?!\w)/).exec(s)) ? (i(), n.push(J("em", {}, ...W(c[1], t))), a += c[0].length) : o === "~" && (c = /^~~(?=\S)([\s\S]*?\S)~~/.exec(s)) ? (i(), n.push(J("del", {}, ...W(c[1], t))), a += c[0].length) : o === "\n" ? (/ {2,}$/.test(r) || r.endsWith("\\") ? (r = r.replace(/(\s{2,}|\\)$/, ""), i(), n.push(J("br"))) : r += " ", a++) : (r += o, a++);
	}
	return i(), n;
}
var G = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/, Mt = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/, Nt = /^\s{0,3}(```+|~~~+)\s*([\w+-]*)\s*$/, Pt = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/, Ft = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/, It = (e) => e.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((e) => e.trim().replace(/\\\|/g, "|"));
function Lt(e, t) {
	let n = G.exec(e[0]), r = n[1].length, i = /\d/.test(n[2]), a = i ? parseInt(n[2], 10) : 1, o = J(i ? "ol" : "ul", i && a !== 1 ? { start: String(a) } : {}), s = null, c = [];
	for (let t of e) {
		let e = G.exec(t);
		e && e[1].length <= r + 1 ? (s = [e[3]], c.push(s)) : s && s.push(t.length > r ? t.slice(Math.min(t.search(/\S|$/), r + 2)) : t.trim());
	}
	for (let e of c) {
		let n = e.findIndex((e, t) => t > 0 && G.test(e)), r = J("li", {}, ...W((n < 0 ? e : e.slice(0, n)).join("\n"), t));
		n > 0 && r.append(Lt(e.slice(n), t)), o.append(r);
	}
	return o;
}
function Rt(e, t) {
	let n = [], r = 0, i = (e) => e === void 0 || !e.trim();
	for (; r < e.length;) {
		let a = e[r];
		if (i(a)) {
			r++;
			continue;
		}
		let o;
		if (o = Nt.exec(a)) {
			let t = e.findIndex((e, t) => t > r && e.trim().startsWith(o[1])), i = e.slice(r + 1, t < 0 ? e.length : t);
			n.push(J("pre", {}, J("code", o[2] ? { "data-lang": o[2] } : {}, i.join("\n")))), r = t < 0 ? e.length : t + 1;
			continue;
		}
		if (o = Pt.exec(a)) {
			n.push(J(`h${o[1].length}`, {}, ...W(o[2], t))), r++;
			continue;
		}
		if (Mt.test(a)) {
			n.push(J("hr")), r++;
			continue;
		}
		if (/^\s{0,3}>/.test(a)) {
			let a = [];
			for (; r < e.length && !i(e[r]) && (/^\s{0,3}>/.test(e[r]) || a.length) && (/^\s{0,3}>/.test(e[r]) || !G.test(e[r]) && !Pt.test(e[r]));) a.push(e[r].replace(/^\s{0,3}>\s?/, "")), r++;
			n.push(J("blockquote", {}, ...Rt(a, t)));
			continue;
		}
		if (a.includes("|") && Ft.test(e[r + 1] ?? "") && e[r + 1].includes("-")) {
			let o = It(a), s = It(e[r + 1]).map((e) => e.startsWith(":") && e.endsWith(":") ? "center" : e.endsWith(":") ? "right" : ""), c = (e) => s[e] ? { style: `text-align:${s[e]}` } : {}, l = [];
			for (r += 2; r < e.length && !i(e[r]) && e[r].includes("|");) l.push(It(e[r++]));
			n.push(J("div", { class: "md-table" }, J("table", {}, J("thead", {}, J("tr", {}, ...o.map((e, n) => J("th", c(n), ...W(e, t))))), J("tbody", {}, ...l.map((e) => J("tr", {}, ...o.map((n, r) => J("td", c(r), ...W(e[r] ?? "", t)))))))));
			continue;
		}
		if (G.test(a)) {
			let o = G.exec(a)[1].length, s = (e) => /\d/.test(G.exec(e)[2]), c = s(a), l = [];
			for (; r < e.length;) {
				let t = e[r];
				if (l.length && G.test(t) && G.exec(t)[1].length <= o + 1 && s(t) !== c) break;
				if (i(t)) {
					let t = e[r + 1];
					if (t !== void 0 && (G.test(t) || /^\s{2,}\S/.test(t)) && (G.exec(t)?.[1].length ?? 99) >= o) {
						r++;
						continue;
					}
					break;
				}
				if (!G.test(t) && l.length && (Pt.test(t) || Nt.test(t) || Mt.test(t))) break;
				l.push(t), r++;
			}
			n.push(Lt(l, t));
			continue;
		}
		let s = [];
		for (; r < e.length && !i(e[r]);) {
			let i = e[r];
			if (s.length && /^\s{0,3}(=+|-+)\s*$/.test(i)) {
				n.push(J(i.includes("=") ? "h1" : "h2", {}, ...W(s.join("\n"), t))), s.length = 0, r++;
				break;
			}
			if (s.length && (Pt.test(i) || Nt.test(i) || G.test(i) || /^\s{0,3}>/.test(i) || Mt.test(i))) break;
			s.push(i), r++;
		}
		s.length && n.push(J("p", {}, ...W(s.join("\n").trim(), t)));
	}
	return n;
}
function zt(e, t) {
	return J("div", { class: "md" }, ...Rt(String(e ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n"), t));
}
// src/pages.ts
var Bt = "ovos-page/1";
function Vt(e, t) {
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
var Ht = /^\s*\{\{([^}]+)\}\}\s*$/;
function K(e, t) {
	if (typeof e != "string") return e;
	let n = Ht.exec(e);
	return n ? Vt(n[1], t) : e.replace(/\{\{([^}]+)\}\}/g, (e, n) => {
		let r = Vt(n, t);
		return r == null || r === "None" ? "" : typeof r == "object" ? JSON.stringify(r) : String(r);
	});
}
var q = (e, t) => {
	let n = K(e, t);
	return n == null || n === "None" ? "" : String(n);
}, Ut = (e) => !(e == null || e === "" || e === !1 || e === 0 || e === "None" || Array.isArray(e) && !e.length), Wt = (e, t, n) => Array.isArray(e.children) ? e.children.map((e) => Kt(e, t, n)) : [], Gt = {
	heading: (e, t) => J("h1", {}, q(e.text, t)),
	text: (e, t) => J("p", { class: `body${e.muted ? " muted" : ""}${e.size === "large" ? " large" : ""}` }, q(e.text, t)),
	markdown: (e, t, n) => zt(q(e.text, t), n),
	big: (e, t) => J("span", { class: "big" }, q(e.text, t)),
	image: (e, t, n) => {
		let r = X(K(e.src, t), n, "src");
		return r ? J("img", {
			src: r,
			alt: q(e.alt ?? "", t),
			style: `object-fit:${e.fit === "cover" ? "cover" : "contain"}`
		}) : null;
	},
	row: (e, t, n) => J("div", { class: "p-row" }, ...Wt(e, t, n)),
	column: (e, t, n) => J("div", { class: "p-column" }, ...Wt(e, t, n)),
	chips: (e, t) => J("ul", { class: "chips" }, ...(Array.isArray(e.items) ? e.items : []).map((e) => J("li", {}, J("strong", {}, q(e.value, t)), J("span", {}, q(e.label, t))))),
	list: (e, t, n) => {
		let r = K(e.each, t), i = Array.isArray(r) ? r : [], a = e.item ?? {};
		return J("ul", { class: e.style === "tiles" ? "forecast" : e.style === "grid" ? "p-grid" : "p-list" }, ...i.map((e) => {
			let r = [e, ...t], i = a.image === void 0 ? void 0 : X(K(a.image, r), n, "image"), o = a.on !== void 0 && Ut(K(a.on, r)), s = o ? { class: "on" } : {};
			if (a.event !== void 0) {
				let e = a.data ?? {}, t = Object.fromEntries(Object.entries(e).map(([e, t]) => [e, K(t, r)])), i = () => n.send(String(a.event), t);
				Object.assign(s, {
					role: "button",
					tabindex: "0",
					class: `tap${o ? " on" : ""}`,
					onclick: i,
					onkeydown: (e) => {
						let t = e.key;
						(t === "Enter" || t === " ") && (e.preventDefault(), i());
					}
				}), a.on !== void 0 && (s["aria-pressed"] = String(o));
			}
			return J("li", s, i && J("img", {
				src: i,
				alt: ""
			}), a.label !== void 0 && J("span", { class: "label" }, q(a.label, r)), J("strong", {}, q(a.title, r)), a.subtitle !== void 0 && J("span", { class: "muted" }, q(a.subtitle, r)));
		}));
	},
	button: (e, t, n) => {
		let r = e.data ?? {}, i = Object.fromEntries(Object.entries(r).map(([e, n]) => [e, K(n, t)]));
		return J("button", { onclick: () => n.send(String(e.event ?? "button"), i) }, q(e.label, t));
	},
	buttons: (e, t, n) => J("div", { class: "answers" }, ...Wt(e, t, n)),
	spacer: () => J("div", { class: "p-spacer" })
};
function Kt(e, t, n) {
	if (!e || typeof e != "object" || e.if !== void 0 && !Ut(K(e.if, t))) return "";
	let r = Gt[e.type];
	return r ? r(e, t, n) ?? "" : (n.fault(`a page block of type ${String(e.type)} is not known; left out`), "");
}
function qt(e) {
	let t = e;
	if (!t || t.format !== "ovos-page/1") throw Error(`a page must say format ${Bt}`);
	if (!Array.isArray(t.children)) throw Error("a page needs children");
	return t;
}
function Jt(e, t, n) {
	return Z(`p ${e.align === "top" ? "p-top" : "p-center"}`, ...e.children.map((e) => Kt(e, [t], n)));
}
var Yt = (e) => (t, n) => Jt(e, t, n);
function Xt(e) {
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
function J(e, t = {}, ...n) {
	let r = document.createElement(e);
	for (let [e, n] of Object.entries(t)) typeof n == "function" ? r.addEventListener(e.slice(2).toLowerCase(), n) : n === !0 ? r.setAttribute(e, "") : n !== !1 && r.setAttribute(e, n);
	for (let e of n) e && r.append(e);
	return r;
}
var Y = (e, t, n, r = !1) => {
	let i = e[t];
	if (i == null) r && n.fault(`${t} is missing`);
	else {
		if (typeof i == "string") return i;
		if (typeof i == "number" || typeof i == "boolean") return n.fault(`${t} should be a string`), String(i);
		n.fault(`${t} should be a string`);
	}
};
function X(e, t, n = "image") {
	if (e != null && e !== "") {
		if (typeof e == "string" && (/^https?:\/\//.test(e) || e.startsWith("data:image/"))) return e;
		t.fault(`${n} must be an http(s) URL or a data:image/ URI`);
	}
}
var Zt = (e, t, n) => {
	let r = e[t];
	return r == null ? [] : Array.isArray(r) ? r.filter((e) => typeof e == "object" && !!e) : (n.fault(`${t} should be a list`), []);
}, Qt = (e, t) => {
	let n = Y(e, "title", t);
	return n ? J("h1", {}, n) : null;
}, $t = {
	tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
	credit: "© OpenStreetMap contributors"
};
function en(e, t = $t.credit) {
	$t.tiles = e, $t.credit = t;
}
function tn(e, t, n) {
	let r = 256 * 2 ** n, i = Math.sin(Math.max(-85.0511, Math.min(85.0511, e)) * Math.PI / 180);
	return [(t + 180) / 360 * r, (.5 - Math.log((1 + i) / (1 - i)) / (4 * Math.PI)) * r];
}
function nn(e, t, n) {
	let r = Math.max(2, Math.min(18, Math.round(n))), i = J("div", {
		class: "tiles",
		"aria-hidden": "true"
	}), a = () => {
		let [n, a] = tn(e, t, r), o = Math.floor(n / 256), s = Math.floor(a / 256), c = 2 ** r, l = [];
		for (let e = -3; e <= 3; e++) for (let t = -4; t <= 4; t++) {
			let i = ((o + t) % c + c) % c, u = s + e;
			if (u < 0 || u >= c) continue;
			let d = J("img", {
				src: $t.tiles.replace("{z}", String(r)).replace("{x}", String(i)).replace("{y}", String(u)),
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
	return J("div", {
		class: "map-view",
		"data-noswipe": ""
	}, i, J("div", {
		class: "pin",
		"aria-hidden": "true"
	}), J("div", { class: "zoom" }, J("button", {
		"aria-label": "Zoom in",
		onclick: o(1)
	}, "+"), J("button", {
		"aria-label": "Zoom out",
		onclick: o(-1)
	}, "−")), J("small", { class: "credit" }, $t.credit));
}
var rn = (e, t) => J("div", { class: "bubble ask" }, e && J("h1", { class: e.length <= 70 ? "q short" : "q" }, e), t);
function an(e) {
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
var Z = (e, ...t) => J("section", { class: `page ${e}` }, ...t), on = (e) => e.toLocaleTimeString([], {
	hour: "2-digit",
	minute: "2-digit"
});
function sn(e, t) {
	t();
	let n = setInterval(() => e.isConnected ? t() : clearInterval(n), 1e3);
	return e;
}
function cn(e) {
	let t = Math.max(0, Math.round(e));
	return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
var ln = {
	SYSTEM_loading: (e, t) => Z("loading", J("div", {
		class: "spinner",
		"aria-hidden": "true"
	}), J("p", {}, Y(e, "label", t) ?? "Loading…")),
	SYSTEM_status: (e, t) => {
		let n = e.success !== !1 && e.status !== !1;
		return Z("status", J("div", {
			class: `mark ${n ? "ok" : "bad"}`,
			"aria-hidden": "true"
		}, n ? "✓" : "✕"), J("p", {}, Y(e, "label", t) ?? ""));
	},
	SYSTEM_error: (e, t) => Z("error", J("div", {
		class: "mark bad",
		"aria-hidden": "true"
	}, "!"), J("h1", {}, Y(e, "label", t, !0) ?? "Something went wrong"), Y(e, "detail", t) && J("p", {}, Y(e, "detail", t))),
	SYSTEM_text: (e, t) => {
		let n = Y(e, "text", t, !0) ?? "", r = e.format === "markdown";
		return Z(r ? "text markdown" : "text", Qt(e, t), r ? zt(n, t) : J("p", { class: "body" }, n));
	},
	SYSTEM_image: (e, t) => {
		let n = X(e.image, t);
		!n && e.image === void 0 && t.fault("image is missing");
		let r = Y(e, "fill", t) ?? "PreserveAspectFit", i = /Crop/.test(r) ? "cover" : r === "Stretch" ? "fill" : "contain", a = Y(e, "background_color", t), o = Z("image", Qt(e, t), n ? J("img", {
			src: n,
			alt: Y(e, "caption", t) ?? "",
			style: `object-fit:${i}`
		}) : J("p", { class: "muted" }, "Image unavailable"), Y(e, "caption", t) && J("p", { class: "caption" }, Y(e, "caption", t)));
		return a && /^(#[0-9a-f]{3,8}|[a-z]+|rgba?\([^;{}]*\))$/i.test(a.trim()) && (o.style.background = a.trim()), n && (o.dataset.says = an(n)), o;
	},
	SYSTEM_list: (e, t) => Z("list", Qt(e, t), J("ul", {}, ...Zt(e, "items", t).map((e) => {
		let n = X(e.image, t), r = Y(e, "title", t, !0), i = Y(e, "subtitle", t);
		return J("li", {}, n && J("img", {
			src: n,
			alt: ""
		}), J("div", {}, J("strong", {}, r ?? i ?? ""), r && i && J("span", {}, i)));
	}))),
	SYSTEM_grid: (e, t) => Z("grid", Qt(e, t), J("div", { class: "tiles" }, ...Zt(e, "items", t).map((e) => {
		let n = X(e.image, t);
		return n || t.fault("a grid item has no usable image"), J("figure", {}, n ? J("img", {
			src: n,
			alt: ""
		}) : J("div", { class: "plain" }), Y(e, "title", t) && J("figcaption", {}, Y(e, "title", t)));
	}))),
	SYSTEM_table: (e, t) => {
		let n = Array.isArray(e.columns) ? e.columns.map(String) : (t.fault("columns is missing"), []), r = Array.isArray(e.rows) ? e.rows : (t.fault("rows is missing"), []), i = (e) => n.length ? Array.from({ length: n.length }, (t, n) => e[n] ?? "") : e;
		return Z("table", Qt(e, t), J("div", { class: "scroll" }, J("table", {}, n.length ? J("thead", {}, J("tr", {}, ...n.map((e) => J("th", { scope: "col" }, e)))) : null, J("tbody", {}, ...r.length ? r.map((e) => J("tr", {}, ...i(Array.isArray(e) ? e : [e]).map((e) => J("td", {}, String(e))))) : [J("tr", {}, J("td", {}, "No rows"))]))));
	},
	SYSTEM_html: (e, t) => Z("frame", J("iframe", {
		sandbox: "allow-scripts",
		srcdoc: Y(e, "html", t, !0) ?? "",
		title: "Skill page"
	})),
	SYSTEM_url: (e, t) => {
		let n = Y(e, "url", t, !0) ?? "";
		return Z("frame", /^https?:\/\//.test(n) ? J("iframe", {
			sandbox: "allow-scripts allow-same-origin",
			src: n,
			title: "Web page"
		}) : J("p", { class: "muted" }, "Page unavailable"));
	},
	SYSTEM_clock: () => {
		let e = J("time", { class: "big" });
		return Z("clock", sn(e, () => e.textContent = on(/* @__PURE__ */ new Date())));
	},
	SYSTEM_timer: (e, t) => {
		let n = typeof e.end_time == "number" ? e.end_time : (t.fault("end_time is missing"), NaN), r = e.count_up === !0, i = J("time", { class: "big" });
		return Z("timer", Y(e, "label", t) && J("h1", {}, Y(e, "label", t)), sn(i, () => {
			if (Number.isNaN(n)) return void (i.textContent = "--:--");
			let e = n - Date.now() / 1e3;
			i.textContent = r ? cn(Math.max(0, -e)) : e > 0 ? cn(e) : `Time's up +${cn(-e)}`;
		}));
	},
	SYSTEM_weather: (e, t) => {
		let n = e.current_temp;
		n === void 0 && t.fault("current_temp is missing");
		let r = X(e.icon, t, "icon"), i = Zt(e, "forecast", t).slice(0, 3);
		return Z("weather", Y(e, "location", t) && J("h1", {}, Y(e, "location", t)), J("div", { class: "now" }, r && J("img", {
			src: r,
			alt: ""
		}), J("span", { class: "big" }, n === void 0 ? "" : `${n}°`)), J("p", {}, Y(e, "condition", t, !0) ?? ""), (e.min_temp !== void 0 || e.max_temp !== void 0) && J("p", { class: "muted" }, `${e.min_temp ?? "–"}° / ${e.max_temp ?? "–"}°`), i.length > 0 && J("ul", { class: "forecast" }, ...i.map((e) => J("li", {}, J("strong", {}, typeof e.time == "number" ? (/* @__PURE__ */ new Date(e.time * 1e3)).toLocaleDateString([], { weekday: "short" }) : ""), `${e.min_temp ?? ""}°–${e.max_temp ?? ""}°`))));
	},
	SYSTEM_audio_player: (e, t) => {
		let n = X(e.image, t), r = e.playing === !0, i = [Y(e, "artist", t), Y(e, "album", t)].filter(Boolean).join(" · "), a = J("button", {
			class: "round",
			"aria-label": r ? "Pause" : "Play",
			onclick: () => t.send(r ? "ovos.common_play.pause" : "ovos.common_play.resume")
		}, r ? "❚❚" : "▶");
		return Z("player", n ? J("img", {
			src: n,
			alt: ""
		}) : J("div", { class: "cover" }), J("h1", {}, Y(e, "title", t, !0) ?? ""), i && J("p", {}, i), a);
	},
	SYSTEM_video_player: (e, t) => Z("player", J("div", { class: "cover" }, "▶"), J("h1", {}, Y(e, "title", t) ?? String(e.uri ?? "").split("/").pop() ?? ""), J("p", { class: "muted" }, "Video is not shown on this display.")),
	SYSTEM_media_player: (e, t) => ln.SYSTEM_audio_player({
		title: e.media_title,
		artist: e.media_artist,
		album: e.media_album,
		image: e.media_image,
		playing: e.media_playback_state === "playing" || e.media_playback_state === 1
	}, t),
	SYSTEM_map: (e, t) => {
		let n = Number(e.latitude), r = Number(e.longitude), i = Math.abs(n) <= 90 && Math.abs(r) <= 180;
		i || t.fault("latitude or longitude out of range");
		let a = Y(e, "label", t) ?? "", o = J("p", { class: "muted" }, i ? `${n.toFixed(4)}, ${r.toFixed(4)}` : "Location unavailable");
		return !i || !$t.tiles ? Z("map", J("div", {
			class: "mark",
			"aria-hidden": "true"
		}, "⌖"), J("h1", {}, a), o) : Z("map", nn(n, r, Number(e.zoom) || 13), J("div", { class: "map-text" }, J("h1", {}, a), o));
	},
	SYSTEM_confirm: (e, t) => Z("confirm", rn(Y(e, "question", t, !0) ?? "", J("div", { class: "answers" }, J("button", { onclick: () => t.send("confirm", { answer: !0 }) }, Y(e, "yes_label", t) ?? "Yes"), J("button", { onclick: () => t.send("confirm", { answer: !1 }) }, Y(e, "no_label", t) ?? "No")))),
	SYSTEM_select: (e, t) => Z("select", rn(Y(e, "prompt", t, !0) ?? "", J("div", { class: "answers column" }, ...Zt(e, "items", t).filter((e) => {
		let n = typeof e.label == "string" && (typeof e.value == "string" || typeof e.value == "number");
		return n || t.fault("a select item needs a label and a string or number value"), n;
	}).map((e) => {
		let n = X(e.image, t);
		return J("button", { onclick: () => t.send("select", { value: e.value }) }, n && J("img", {
			src: n,
			alt: ""
		}), String(e.label));
	})))),
	SYSTEM_input: (e, t) => {
		let n = J("input", {
			type: e.secret === !0 ? "password" : "text",
			id: "answer",
			placeholder: Y(e, "placeholder", t) ?? "",
			autocomplete: "off"
		});
		return Z("input", J("form", { onsubmit: (e) => (e.preventDefault(), t.send("input", { text: n.value })) }, J("label", { for: "answer" }, Y(e, "prompt", t, !0) ?? ""), n, J("button", { type: "submit" }, "Send")));
	}
}, un = /* @__PURE__ */ new Set(["SYSTEM_face"]);
ln.SYSTEM_animated_image = ln.SYSTEM_image, ln.SYSTEM_page = (e, t) => {
	try {
		return Jt(qt(e.page), e, t);
	} catch (e) {
		return t.fault(`page: ${e.message}`), Z("text", J("p", { class: "muted" }, ""));
	}
};
function dn(e, t, n, r = "") {
	let i = At[`${r}/${e}`];
	if (i) return i(t, n);
	let a = ln[e];
	return a ? a(t, n) : e.startsWith("SYSTEM_") ? null : fn(t);
}
function fn(e) {
	let t = {
		send: () => {},
		fault: () => {}
	}, n = (t) => typeof e[t] == "string" && e[t].trim() ? e[t] : void 0;
	if (typeof e.image == "string" && X(e.image, t)) return ln.SYSTEM_image(e, t);
	let r = n("title") ?? n("header") ?? n("heading"), i = n("text") ?? n("body") ?? n("description") ?? n("caption") ?? n("label");
	return !r && !i ? null : Z("text", r && J("h1", {}, r), i && J("p", { class: "body" }, i));
}
var pn = 3e3, mn = 8e3, hn = 2.6, gn = 70, _n = 6e3, vn = class {
	mode;
	changed;
	now;
	el = J("section", {
		class: "page speech",
		"aria-live": "polite"
	});
	bubble = J("div", { class: "bubble" });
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
		let t = this.now() - this.lastEnded < pn;
		if (!this.open && !(this.mode === "always" || e.length >= 90 || t)) return;
		clearTimeout(this.linger), this.open || (this.open = !0, this.bubble.replaceChildren(), this.el.replaceChildren(this.bubble), this.lines = 0, this.changed()), this.finishCurrent();
		let n = J("p", { class: "line now" });
		this.bubble.append(n), this.lines++, this.current = {
			text: e,
			words: e.split(/\s+/),
			el: n,
			shown: 0
		}, this.size(), this.startedAt = this.now(), this.duration = this.current.words.length / hn * 1e3, clearTimeout(this.linger), this.linger = setTimeout(() => this.ended(), this.duration + _n), clearInterval(this.timer), this.timer = setInterval(() => this.tick(), 80), this.tick();
	}
	timing(e) {
		if (!this.current || !Array.isArray(e) || !e.length) return;
		let t = e[e.length - 1], n = Array.isArray(t) ? Number(t[1]) : NaN;
		Number.isFinite(n) && n > 0 && (this.duration = n * 1e3), Number.isFinite(n) && n > 0 && (clearTimeout(this.linger), this.linger = setTimeout(() => this.ended(), this.duration + _n));
	}
	ended() {
		this.finishCurrent(), this.lastEnded = this.now(), this.open && (clearTimeout(this.linger), this.linger = setTimeout(() => this.close(), mn));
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
		this.bubble.classList.toggle("short", e <= gn);
	}
	finishCurrent() {
		let e = this.current;
		e && (clearInterval(this.timer), e.el.textContent = e.text, e.el.classList.remove("now"), this.current = null);
	}
}, yn = [
	"top-left",
	"top",
	"top-right",
	"bottom-left",
	"bottom",
	"bottom-right"
], bn = 8, xn = class {
	display;
	places = /* @__PURE__ */ new Map();
	observer;
	constructor(e) {
		this.display = e;
		for (let t of yn) {
			let n = J("div", {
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
		let n = /^(https?:|data:image\/|\/|\.\/)/.test(t.icon), r = J("button", {
			class: "shell-icon",
			"aria-label": t.label,
			title: t.label,
			onclick: () => t.onClick()
		}, n ? J("img", {
			src: t.icon,
			alt: ""
		}) : J("span", { "aria-hidden": "true" }, t.icon));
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
			t > 0 ? this.display.style.setProperty(`--gui1-inset-${e}`, `${Math.ceil(t + bn)}px`) : this.display.style.removeProperty(`--gui1-inset-${e}`);
		};
		i("top", n), i("bottom", r);
	}
	stop() {
		this.observer.disconnect();
	}
}, Sn = "ovos-gui-1", Cn = "default", wn = "ovos-gui-web/0.2.0a32", Q = class extends Error {
	frame;
	constructor(e, t) {
		super(`malformed GUI-1 frame: ${t}`), this.frame = e;
	}
}, Tn = (e = Cn, t = wn) => ({
	type: "hello",
	protocol: Sn,
	version: 1,
	session_id: e,
	client: t
}), En = (e, t, n = {}) => ({
	type: "interaction",
	namespace: e,
	event: t,
	data: n
}), Dn = (e, t) => ({
	type: "focus",
	namespace: e,
	page_number: t
});
function $(e, t) {
	let n = e[t];
	if (typeof n != "string") throw new Q(e, `${t} must be a string`);
	return n;
}
function On(e, t) {
	let n = e[t];
	if (typeof n != "number" || !Number.isInteger(n)) throw new Q(e, `${t} must be an integer`);
	return n;
}
function kn(e, t) {
	let n = e[t];
	if (typeof n != "object" || !n || Array.isArray(n)) throw new Q(e, `${t} must be an object`);
	return n;
}
function An(e) {
	let t = e.index, n = e.page_count;
	if (t !== void 0 || n !== void 0) {
		if (typeof t != "number" || typeof n != "number" || !Number.isInteger(t) || !Number.isInteger(n) || t < 0 || t >= n) throw new Q(e, `index ${t} and page_count ${n} must come together, with 0 <= index < page_count`);
		return {
			index: t,
			count: n
		};
	}
}
function jn(e) {
	if (typeof e != "object" || !e) throw new Q(e, "stack entries must be objects");
	let t = e, n = t.template;
	if (n != null && typeof n != "string") throw new Q(t, "template must be a string or null");
	return {
		skillId: $(t, "skill_id"),
		template: n ?? null,
		data: kn(t, "data"),
		entry: An(t)
	};
}
function Mn(e) {
	if (typeof e != "object" || !e || Array.isArray(e)) throw new Q(e, "not an object");
	let t = e;
	switch (t.type) {
		case "welcome": return {
			type: "welcome",
			protocol: $(t, "protocol"),
			version: On(t, "version"),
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
			data: kn(t, "data"),
			sessionId: $(t, "session_id"),
			entry: An(t)
		};
		case "session_update": return {
			type: "session_update",
			skillId: $(t, "skill_id"),
			data: kn(t, "data"),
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
			data: kn(t, "data"),
			sessionId: $(t, "session_id")
		};
		case "snapshot": {
			let e = t.stack;
			if (!Array.isArray(e)) throw new Q(t, "stack must be a list");
			let n = t.ambient === void 0 ? {} : kn(t, "ambient");
			return {
				type: "snapshot",
				sessionId: $(t, "session_id"),
				stack: e.map(jn),
				ambient: Object.fromEntries(Object.entries(n).map(([e]) => [e, kn(n, e)]))
			};
		}
		default: throw new Q(t, `unknown frame type ${String(t.type)}`);
	}
}
// src/gui1/client.ts
var Nn = class {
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
}, Pn = 3e3, Fn = 3e3, In = class {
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
			t = setTimeout(() => n(!1), Pn), e.onMessage = (e) => {
				let t = this.decode(e);
				t && (this.welcomed ? this.deliver(t) : t.type === "welcome" && t.sessionId === this.sessionId ? (this.welcomed = !0, n(!0)) : (this.fault(`expected welcome for ${this.sessionId}, got ${t.type}`), n(!1)));
			}, e.onClose = () => {
				let e = this.welcomed;
				this.welcomed = !1, n(!1), e && this.options.onStatus?.(!1), this.scheduleRetry();
			};
		});
		try {
			await e.open(), e.send(JSON.stringify(Tn(this.sessionId)));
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
		}, Fn));
	}
	decode(e) {
		try {
			return Mn(JSON.parse(e));
		} catch (t) {
			this.fault(t instanceof Q ? t.message : `not JSON: ${e.slice(0, 80)}`);
			return;
		}
	}
	deliver(e) {
		"sessionId" in e && e.sessionId !== this.sessionId ? this.fault(`frame for session ${e.sessionId} ignored`) : this.options.onFrame(e);
	}
	fault(e) {
		this.options.onFault?.(e);
	}
}, Ln = class {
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
}, Rn = "gui.player.media.service.", zn = {
	STOPPED: 0,
	PLAYING: 1,
	PAUSED: 2
}, Bn = {
	LOADING: 2,
	LOADED: 3,
	STALLED: 4,
	BUFFERING: 5,
	END: 7,
	INVALID: 8
}, Vn = (e) => {
	try {
		e.play()?.catch(() => {});
	} catch {}
}, Hn = class {
	emit;
	el;
	meta = {};
	changed = () => {};
	stopping = !1;
	wanted = !1;
	whenBack(e = 0) {
		if (this.wanted && !this.stopping) {
			if (this.el.isConnected) return Vn(this.el);
			e < 120 ? setTimeout(() => this.whenBack(e + 1), 50) : (this.wanted = !1, this.emit(Rn + "sync.status", { state: zn.PAUSED }));
		}
	}
	constructor(e) {
		this.emit = e;
		let t = document.createElement("video");
		t.className = "media", t.playsInline = !0, t.controls = !1, t.addEventListener("click", () => this.toggle()), t.addEventListener("timeupdate", () => this.tick()), t.addEventListener("durationchange", () => this.changed()), t.preload = "auto", this.el = t;
		let n = (t) => e(Rn + "sync.status", { state: t }), r = (t) => e(Rn + "current.media.status", { status: t });
		t.addEventListener("loadstart", () => r(Bn.LOADING)), t.addEventListener("loadeddata", () => r(Bn.LOADED)), t.addEventListener("waiting", () => r(Bn.BUFFERING)), t.addEventListener("stalled", () => r(Bn.STALLED)), t.addEventListener("playing", () => {
			n(zn.PLAYING), this.changed();
		}), t.addEventListener("pause", () => {
			if (!(this.stopping || t.ended)) {
				if (!t.isConnected && this.wanted) return this.whenBack();
				this.wanted = !1, n(zn.PAUSED);
			}
		}), t.addEventListener("ended", () => {
			r(Bn.END), n(zn.STOPPED), this.changed();
		}), t.addEventListener("error", () => {
			t.getAttribute("src") && r(Bn.INVALID);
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
					this.emit(Rn + "current.media.status", { status: Bn.INVALID });
					break;
				}
				this.meta = {}, this.stopping = !1, n.src = t.track, n.loop = t.repeat === !0, this.wanted = !0, Vn(n), this.emit(Rn + "get.meta"), this.changed();
				break;
			case "pause":
				this.wanted = !1, n.pause();
				break;
			case "resume":
				this.wanted = !0, Vn(n);
				break;
			case "stop":
				this.stopping = !0, this.wanted = !1, n.pause(), n.removeAttribute("src"), n.load(), this.emit(Rn + "sync.status", { state: zn.STOPPED }), this.changed();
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
		e.input.value = String(t), e.input.style.setProperty("--done", `${t / Number(e.input.max) * 100}%`), e.now.textContent = yt(t);
	}
	seekBar() {
		let e = this.el.duration * 1e3;
		if (!Number.isFinite(e) || e <= 0) return !1;
		let t = this.el.currentTime * 1e3, n = document.createElement("span");
		n.className = "time", n.textContent = yt(t);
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
			n.textContent = yt(Number(r.value)), r.style.setProperty("--done", `${Number(r.value) / e * 100}%`);
		}), r.addEventListener("change", () => {
			i(!1), this.el.currentTime = Number(r.value) / 1e3;
		});
		let a = document.createElement("span");
		a.className = "time", a.textContent = yt(e);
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
		this.el.paused ? (this.wanted = !0, Vn(this.el)) : (this.wanted = !1, this.el.pause());
	}
}, Un = {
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
}, Wn = [
	"eye",
	"eyeDim",
	"mouth",
	"accent",
	"led",
	"matrix",
	"matrixGlow"
], Gn = /^#[0-9a-fA-F]{6}$/, Kn = [
	"lens",
	"block",
	"visor",
	"aperture",
	"mono",
	"oval",
	"pixel",
	"dot",
	"mark1-ring"
], qn = [
	"outline",
	"solid",
	"mark1-matrix",
	"waveform",
	"bars",
	"grille",
	"orb",
	"none"
], Jn = [.../* @__PURE__ */ new Set([
	"rest",
	"blink",
	"surprised",
	"waiting",
	"sleepy",
	"happy",
	...Object.keys(Ue),
	...Object.keys(ce),
	...Object.keys(Xe)
])];
function Yn() {
	let e = he();
	return {
		preset: nt,
		eyes: [.../* @__PURE__ */ new Set([...Kn, ...e.eyes])],
		mouth: [.../* @__PURE__ */ new Set([...qn, ...e.mouth])],
		mouthSize: ["regular", "large"],
		colours: Object.keys(Un),
		expression: Jn
	};
}
function Xn(e, t, n = []) {
	let r = { ...e };
	if (t.pack && typeof t.pack == "object") {
		let e = t.pack;
		e.format === "ovos-face/1" && typeof e.name == "string" && e.layout ? (r.pack = structuredClone(e), r.preset = e.name, delete r.eyes, delete r.mouth, delete r.mouthSize, delete r.colours) : n.push("pack (not an ovos-face/1 data pack)");
	} else typeof t.preset == "string" && t.preset && (delete r.pack, r.preset = t.preset, delete r.eyes, delete r.mouth, delete r.mouthSize, delete r.colours);
	let i = Yn();
	for (let e of ["eyes", "mouth"]) {
		let a = t[e];
		a !== void 0 && (a === null || a === "" ? delete r[e] : typeof a == "string" && i[e].includes(a) ? r[e] = a : n.push(`${e} ${JSON.stringify(a)}`));
	}
	t.mouthSize !== void 0 && (t.mouthSize === "regular" || t.mouthSize === "large" ? r.mouthSize = t.mouthSize : n.push(`mouthSize ${JSON.stringify(t.mouthSize)}`));
	let a = t.colours;
	if (a === null) delete r.colours;
	else if (typeof a == "string") Un[a.trim().toLowerCase()] ? r.colours = a.trim().toLowerCase() : n.push(`colours ${JSON.stringify(a)}`);
	else if (a && typeof a == "object") {
		let e = {};
		for (let [t, r] of Object.entries(a)) Wn.includes(t) && typeof r == "string" && Gn.test(r) ? e[t] = r.toUpperCase() : n.push(`colours.${t} ${JSON.stringify(r)}`);
		r.colours = e;
	}
	return r;
}
async function Zn(e, t) {
	let n = (e) => typeof e == "string" ? e : e.style, r = he();
	return r.eyes.includes(n(e.eyes)) && r.mouth.includes(n(e.mouth)) || await ot("robot", t), I(e);
}
async function Qn(e, t = {}) {
	let n = e.pack ? await Zn(e.pack, t) : await ot(e.preset, t);
	if (!e.eyes && !e.mouth && !e.mouthSize && !e.colours) return n;
	let r = he();
	(e.eyes && !r.eyes.includes(e.eyes) || e.mouth && !r.mouth.includes(e.mouth)) && await ot("robot", t);
	let i = structuredClone(n.manifest);
	if (i.name = "custom", e.eyes && (i.eyes = e.eyes), e.mouth && (i.mouth = e.mouth), e.colours && (i.palette = {
		...n.palette,
		...typeof e.colours == "string" ? Un[e.colours] : e.colours
	}), e.mouthSize === "large") for (let e of [i.layout.full, i.layout.compact]) e && (e.mouth = {
		...e.mouth,
		w: e.mouth.w * 1.4
	});
	return I(i, n.baseUrl);
}
// src/display.ts
var $n = /* @__PURE__ */ new Set(["ovos-skill-hygge.emkay-voice", "ovos-skill-photo-frame.emkay-voice"]), er = 4e3;
function tr(e, t) {
	let r = J("canvas", { "aria-hidden": "true" }), i = J("button", {
		class: "face",
		"aria-label": "Talk",
		onclick: () => t.onTalk?.()
	}, r), a = J("div", {
		class: "page-area",
		"aria-live": "polite"
	}), o = J("p", {
		class: "caption-line",
		"aria-live": "polite"
	}), s = J("span", {
		class: "link",
		role: "status",
		"aria-label": "Not connected"
	}), l = J("div", {
		class: "ask-over",
		"aria-live": "assertive"
	}), u = J("div", { class: "gui1-display resting" }, a, l, i, o, s);
	e.append(u);
	let d = new xn(u), f = null, p = !1, m = !1, h, g = () => {
		p && (p = !1, clearTimeout(h), m && setTimeout(() => {
			m = !1, F();
		}, 0));
	};
	a.addEventListener("pointerdown", (e) => {
		f = {
			x: e.clientX,
			y: e.clientY,
			t: e.timeStamp,
			target: e.target
		}, p = !0, clearTimeout(h), h = setTimeout(g, 1500);
	}), a.addEventListener("pointercancel", g), a.addEventListener("pointerup", (e) => {
		let n = f;
		if (f = null, setTimeout(g, 0), !n) return;
		let r = e.clientX - n.x, i = e.clientY - n.y, a = e.timeStamp - n.t;
		if (Math.abs(r) > 60 && Math.abs(i) < 40 && a < 700) return void t.onBack?.();
		Math.hypot(r, i) > 12 || a > 500 || n.target instanceof Element && n.target.closest("button, a, input, select, textarea, label, iframe, [role=button], [tabindex]") || t.onTalk?.();
	});
	let _ = t.fullscreen !== !1, v = (e) => {
		[...a.querySelectorAll("iframe")].find((t) => t.contentWindow === e.source) && e.data?.type === "mycroft.mic.listen" && (u.classList.contains("fullscreen") && b(), t.onTalk?.());
	};
	window.addEventListener("message", v);
	let y, b = () => {
		u.classList.add("peek"), clearTimeout(y), y = setTimeout(() => u.classList.remove("peek"), er);
	};
	u.addEventListener("pointerdown", () => {
		u.classList.contains("fullscreen") && b();
	}, !0);
	let x = /* @__PURE__ */ new Set(), S = (e) => {
		x.has(e) || (x.add(e), t.onFault?.(e));
	}, C = new $e(), w = t.face ?? "emkay", T = new et(r, C, rt(w) ?? rt("visage"));
	T.forceStill = t.motion === "cut";
	let E = t.faceSpec ?? { preset: w }, D = async (e) => {
		T.face = await Qn(e, { trustedOrigins: t.trustedOrigins }), E = e, u.dataset.face = e.preset, u.dataset.custom = String(T.face.manifest.name === "custom"), T.sync(), T.draw();
	}, O = (e) => D({ preset: e });
	(t.faceSpec || !rt(w)) && D(E).catch((e) => S(`face ${E.preset}: ${e.message}`)), u.dataset.face = T.face.manifest.name;
	let k = new Ln(), A = { matches: !1 };
	typeof ResizeObserver == "function" && new ResizeObserver(() => {
		let e = u.clientWidth, t = u.clientHeight, n = e >= 720 && t > 0 && e / t >= 4 / 3;
		n !== A.matches && (A.matches = n, F());
	}).observe(u);
	let j = "", ee, M = new vn(t.speech ?? "long", () => {
		j = "\0", F();
	}), te = /* @__PURE__ */ new Set(), ne = (e, n) => {
		let r = `${e}/${n}`;
		return !t.pageSource || te.has(r) || n === "SYSTEM_page" ? !1 : (te.add(r), t.pageSource(e, n).then((e) => {
			e && wt(r, Yt(qt(e)));
		}).catch((e) => S(`${r}: its page could not be used (${e.message})`)).finally(() => {
			j = "\0", F();
		}), !0);
	}, N = new Hn((e, t = {}) => R({
		type: "bus",
		msg_type: e,
		data: t
	}));
	N.changed = () => {
		j = "\0", F();
	};
	let re = (e) => typeof e == "string" ? e : "";
	wt("ovos.common_play/OVOSVideoPlayer", (e, t) => {
		let n = re(N.meta.title) || re(e.title), r = re(N.meta.artist) || re(e.artist), i = (e, t, n, r) => J("button", {
			class: n,
			"aria-label": e,
			title: e,
			onclick: r
		}, t);
		return Z("player video", J("div", { class: "now" }, N.el, J("div", { class: "what" }, J("h1", {}, n || "Video"), r && J("p", {}, r))), N.seekBar(), J("div", { class: "transport" }, i("Previous", "⏮", "flat", () => t.send("previous")), i(N.playing ? "Pause" : "Play", N.playing ? "❚❚" : "▶", "round", () => N.toggle()), i("Next", "⏭", "flat", () => t.send("next")), i("Full screen", "⛶", "flat", () => N.fullscreen())));
	});
	for (let e of ["play", "pause"]) N.el.addEventListener(e, () => N.changed());
	let ie = () => ({
		...E,
		preset: E.preset,
		available: Yn()
	}), ae = (e) => {
		let t = ie();
		for (let e of ["ovos", "visage"]) R({
			type: "bus",
			msg_type: `${e}.face.state`,
			data: t
		});
		e && R({
			type: "bus",
			msg_type: `${e}.response`,
			data: t
		});
	}, oe = (e, n) => {
		let r = /^(ovos|visage)\.face\.(set|get|picker)$/.exec(e);
		if (!r) return !1;
		if (r[2] === "picker") t.onFacePicker ? t.onFacePicker() : S("face picker: this display has none");
		else if (r[2] === "get") ae(e);
		else {
			let r = [], i = Xn(E, n, r);
			r.length && S(`${e}: not used: ${r.join(", ")}`), D(i).then(() => {
				t.onFaceChange?.(i), ae(e);
			}).catch((t) => {
				S(`${e}: ${t.message}`), ae(e);
			});
		}
		return !0;
	}, se = (e, t) => R(Dn(e, t)), ce = (e, t, n) => J("nav", {
		class: "pager",
		"aria-label": "Pages"
	}, J("button", {
		class: "turn",
		"aria-label": "Previous page",
		disabled: t === 0,
		onclick: () => se(e, t - 1)
	}, "‹"), ...Array.from({ length: n }, (r, i) => J("button", {
		class: i === t ? "dot on" : "dot",
		"aria-label": `Page ${i + 1} of ${n}`,
		"aria-current": i === t && "page",
		onclick: () => se(e, i)
	})), J("button", {
		class: "turn",
		"aria-label": "Next page",
		disabled: t === n - 1,
		onclick: () => se(e, t + 1)
	}, "›")), le = null;
	a.addEventListener("pointerdown", (e) => {
		le = e.target.closest("input, textarea, select, iframe, .queue, [data-noswipe]") ? null : [e.clientX, e.clientY];
	}), a.addEventListener("pointerup", (e) => {
		let t = k.current;
		if (!le || !t?.entry || t.entry.count < 2) return;
		let n = e.clientX - le[0], r = e.clientY - le[1];
		if (le = null, Math.abs(n) < 60 || Math.abs(r) > Math.abs(n) * .6) return;
		let i = t.entry.index + (n < 0 ? 1 : -1);
		i >= 0 && i < t.entry.count && se(t.skillId, i);
	});
	let ue = "", de, fe = (e) => e.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), pe = () => {
		ue = "", clearTimeout(de), l.childElementCount && (l.replaceChildren(), l.classList.remove("on"));
	}, me = () => {
		let e = a.firstElementChild, t = ue;
		if (clearTimeout(de), !t || !e || e === M.el || M.mode === "off") return;
		let n = [
			e.textContent ?? "",
			...[...e.querySelectorAll("[data-says]")].map((e) => e.dataset.says ?? ""),
			e.dataset?.says ?? ""
		];
		if (fe(n.join(" ")).includes(fe(t))) return;
		let r = J("div", {
			class: "bubble",
			role: "status",
			onclick: () => pe()
		}, J("p", { class: t.length <= 70 ? "line q short" : "line q" }, t));
		l.replaceChildren(r), l.classList.add("on"), de = setTimeout(pe, 45e3);
	};
	l.addEventListener("pointerdown", (e) => e.stopPropagation());
	let P = {
		id: "",
		skill: "",
		index: 0
	}, he = 0, ge, F = () => {
		let e = a.firstElementChild, t = !1, n = k.current, r = n && n.template && !un.has(n.template), o = (n ? `${n.skillId}|${n.template}|${n.entry?.index ?? 0}/${n.entry?.count ?? 1}|${JSON.stringify(n.data)}` : "") + (M.open ? "|speech" : ""), s = a.querySelector(".page[data-hold=\"1\"]");
		o !== j && s && (s.addEventListener("pointerup", () => F(), { once: !0 }), s.addEventListener("change", () => F(), { once: !0 }));
		let c = n && r ? `${n.skillId}|${n.template}|${n.entry?.index ?? 0}` : "", l = o !== j && !!c && e !== null && e !== M.el && c === `${P.id}|${P.index}`;
		if (o !== j && !s && p) {
			m = !0;
			return;
		}
		if (l && !s && performance.now() - he < 50) {
			clearTimeout(ge), ge = setTimeout(F, 50);
			return;
		}
		if (o !== j && !s) {
			if (j = o, clearTimeout(ge), he = performance.now(), r && ne(n.skillId, n.template)) return;
			let i = r && dn(n.template, n.data, {
				send: (e, t = {}) => R(En(n.skillId, e, t)),
				fault: (e) => S(`${n.template}: ${e}`)
			}, n.skillId);
			r && !i && S(`${n.template}: not a template this display renders; declined`), i && M.close(), i && n.entry && n.entry.count > 1 && i.append(ce(n.skillId, n.entry.index, n.entry.count));
			let s = n && i ? `${n.skillId}|${n.template}` : "", c = n?.entry?.index ?? 0, u = i && n && e && n.skillId === P.skill && (n.entry?.count ?? 1) > 1 && c !== P.index;
			u && i.classList.add(c > P.index ? "turn-next" : "turn-prev"), t = !!i && l && !u, s === P.id && i || pe(), P = {
				id: s,
				skill: n?.skillId ?? "",
				index: c
			};
			let d = i ? [i] : M.open ? [M.el] : [];
			!d.length && a.childElementCount && !a.querySelector("iframe") && ye() && _e();
			let f = t && e instanceof HTMLElement ? e.scrollTop : 0;
			a.replaceChildren(...d), f && i && (i.scrollTop = f), n?.template === "SYSTEM_face" && (C.sleeping = !!n.data.sleeping);
		}
		let d = a.childElementCount > 0, f = i.getBoundingClientRect(), h = u.classList.contains("content"), g = d && !!n && _ && (n.data.fullscreen === !0 || $n.has(n.skillId));
		u.classList.toggle("fullscreen", g), g || u.classList.remove("peek"), u.classList.toggle("content", d), u.classList.toggle("speaking-page", d && a.firstElementChild === M.el), u.classList.toggle("resting", !d), d !== h && !g && ye() ? be(f, d) : L && d === h ? T.sync() : (ve(d && !A.matches), T.sync(), T.draw()), d && a.firstElementChild !== e && !t && !g && ye() && a.animate([{
			opacity: 0,
			transform: "translateY(14px)"
		}, {
			opacity: 1,
			transform: "none"
		}], {
			duration: 320,
			delay: h ? 0 : 140,
			easing: "cubic-bezier(.2,.8,.2,1)",
			fill: "backwards"
		});
	}, _e = () => {
		let e = a.cloneNode(!0), t = getComputedStyle(a);
		e.classList.add("leaving"), e.removeAttribute("aria-live"), Object.assign(e.style, {
			display: "block",
			left: t.left,
			right: t.right,
			top: t.top,
			bottom: t.bottom,
			pointerEvents: "none"
		}), a.after(e);
		let n = e.animate([{ opacity: 1 }, {
			opacity: 0,
			transform: "translateY(10px)"
		}], {
			duration: 240,
			easing: "ease-in"
		});
		n.onfinish = n.oncancel = () => e.remove();
	}, ve = (e) => {
		T.compact = e, u.dataset.badge = String(e);
	}, I = matchMedia("(prefers-reduced-motion: reduce)"), ye = () => !T.forceStill && !I.matches && typeof i.animate == "function", L = null, be = (e, t) => {
		L?.cancel();
		let n = i.getBoundingClientRect(), r = (e) => Math.min(e.width, e.height), a = (e) => [e.left + e.width / 2, e.top + e.height / 2];
		if (!e.width || !n.width) {
			ve(t && !A.matches), T.sync(), T.draw();
			return;
		}
		let [o, s] = a(e), [c, l] = a(n), d = "cubic-bezier(.3,.7,.2,1)";
		if (t) {
			i.classList.add("holding");
			let e = i.getBoundingClientRect(), [t, o] = a(e), s = r(n) / r(e), f = i.animate([{ transform: "none" }, { transform: `translate(${c - t}px, ${l - o}px) scale(${s})` }], {
				duration: 420,
				easing: d
			});
			L = f, f.onfinish = f.oncancel = () => {
				L === f && (i.classList.remove("holding"), ve(u.classList.contains("content") && !A.matches), T.sync(), T.draw(), L = null);
			};
		} else {
			i.classList.remove("holding"), ve(!1), T.sync(), T.draw();
			let t = r(e) / r(n), a = i.animate([{ transform: `translate(${o - c}px, ${s - l}px) scale(${t})` }, { transform: "none" }], {
				duration: 420,
				easing: d
			});
			L = a, a.onfinish = a.oncancel = () => {
				L === a && (L = null);
			};
		}
	}, xe = new c(C, () => {
		u.dataset.mode = C.mode, T.sync();
	}), R = (e) => {
		z.send(e) ? t.onSent?.(e) : S("not connected; the answer was not sent");
	}, z = new In(t.transport, {
		sessionId: t.sessionId,
		onFrame: (e) => {
			if (k.apply(e), e.type === "status") {
				if (N.handle(e.eventName, e.data) || oe(e.eventName, e.data)) return;
				xe.handle(e.eventName, e.data);
				let r = n(e.eventName), i = r === "thinkEnd" && e.eventName.endsWith("speak") && typeof e.data.utterance == "string";
				i ? M.said(e.data.utterance) : r === "speakStart" ? M.started() : r === "visemes" ? M.timing(e.data.visemes) : r === "speakEnd" ? M.ended() : (r === "listenStart" || r === "thinkStart" || r === "stopped") && M.close(), i ? (pe(), e.data.expect_response === !0 && (ue = e.data.utterance.trim(), de = setTimeout(me, 1500))) : r === "speakStart" && ue && !l.childElementCount ? me() : (r === "thinkStart" || r === "stopped") && pe(), t.captions !== !1 && e.eventName === "ovos.utterance.speak" && typeof e.data.utterance == "string" && (o.textContent = e.data.utterance, clearTimeout(ee), ee = setTimeout(() => o.textContent = "", 6e3));
				return;
			}
			F();
			let r = k.current;
			e.type === "template" && r?.entry && (a.onpointerdown = () => R(Dn(r.skillId, r.entry.index)));
		},
		onFault: S,
		onStatus: (e) => {
			s.classList.toggle("up", e), s.setAttribute("aria-label", e ? "Connected" : "Not connected");
		}
	});
	return z.connect(), F(), {
		client: z,
		state: k,
		face: C,
		setFace: O,
		setFaceSpec: D,
		get faceSpec() {
			return E;
		},
		shell: d,
		setMotion: (e) => {
			T.forceStill = e === "cut", T.sync();
		},
		setSpeech: (e) => {
			M.mode = e, e === "off" && M.close();
		},
		setFullscreen: (e) => {
			_ = e, F();
		},
		stop: () => {
			z.stop(), d.stop(), window.removeEventListener("message", v), u.remove();
		}
	};
}
// src/gui1/legacy.ts
var nr = "mycroft.system.active_skills", rr = /^(ovos|visage)\.face\.(set|get|picker)$/, ir = /^(ovos|visage)\.face\.(state|set\.response|get\.response)$/, ar = "page_gained_focus", or = {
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
function sr(e) {
	let t = e.split("/").pop().replace(/\.qml$/i, "");
	return or[t] ?? t;
}
var cr = class {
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
				if (t === nr) {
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
				let n = t === nr ? this.active : this.ns(t).data[e.property];
				n?.splice(e.to, 0, ...n.splice(e.from, r));
				break;
			}
			case "mycroft.session.list.remove":
				if (t === nr) for (let e of this.active.splice(n, r)) this.ns(e).pages = [], this.ns(e).focus = 0;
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
			case "mycroft.events.triggered": t !== "system" && e.event_name === ar && (this.ns(t).focus = Number(e.data?.number ?? 0) | 0);
		}
	}
	shown() {
		return this.active.filter((e) => this.ns(e).pages.length).map((e) => {
			let t = this.ns(e), n = Math.min(t.focus, t.pages.length - 1);
			return {
				skillId: e,
				template: sr(t.pages[n]),
				data: t.data,
				index: n,
				count: t.pages.length
			};
		});
	}
}, lr = (e, t) => JSON.stringify(e) === JSON.stringify(t), ur = class {
	gui;
	core;
	options;
	onMessage = () => {};
	onClose = () => {};
	state = new cr();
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
			protocol: Sn,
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
		})), this.options.hello && (this.state = new cr(), this.gui.send(JSON.stringify(this.options.hello)));
		else if (t.type === "interaction") this.event(String(t.namespace), String(t.event), t.data ?? {});
		else if (t.type === "bus" && (String(t.msg_type).startsWith("gui.player.media.service.") || ir.test(String(t.msg_type)))) this.core?.send(JSON.stringify({
			type: t.msg_type,
			data: t.data ?? {},
			context: { source: "ovos-gui-web" }
		}));
		else if (t.type === "focus") {
			this.event(String(t.namespace), ar, {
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
			}) : lr(e.data, r.data) || this.emit({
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
		let r = String(t.type ?? "");
		(n(r) || r.startsWith("gui.ambient.") || r.startsWith("gui.player.media.service.") || rr.test(r)) && this.emit({
			type: "status",
			event_name: r,
			data: t.data ?? {},
			session_id: this.session
		});
	}
}, dr = class {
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
function fr(e, t = {}) {
	let n = `ovos-gui-web-${Math.random().toString(36).slice(2, 8)}`, r = new dr(e), i = {
		gui_id: n,
		framework: "qt5"
	}, a, o = new Promise((e) => a = e), s = {
		onMessage: () => {},
		onClose: () => {},
		async open() {
			let e = new dr(await o);
			e.onMessage = (e) => s.onMessage(e), e.onClose = () => s.onClose(), await e.open(), s.send = (t) => e.send(t), s.close = () => e.close(), e.send(JSON.stringify({
				type: "mycroft.gui.connected",
				...i
			}));
		},
		send: () => {},
		close: () => {}
	}, c = new ur(s, r, t), l = c.open.bind(c);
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
// src/panel/client.ts
var pr = class extends Error {
	status;
	constructor(e, t) {
		super(t), this.status = e;
	}
	get locked() {
		return this.status === 401 || this.status === 403;
	}
};
function mr(e, t = {}) {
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
			throw new pr(e.status, typeof n == "string" ? n : e.statusText || String(e.status));
		}
		return t;
	}, s = (e, t) => i(`api/cp/${encodeURIComponent(e)}${t}`), c = null, l = /* @__PURE__ */ new Map();
	return {
		url: i,
		page: (e, t) => r(s(e, `/page?lang=${encodeURIComponent(t)}`), { headers: a(!1) }).then(o),
		post: (e, t, n) => r(s(e, t), {
			method: "POST",
			headers: a(!0),
			body: JSON.stringify(n ?? {})
		}).then(o),
		get: (e, t) => r(s(e, t), { headers: a(!1) }).then(o),
		upload: (e, t) => r(s(e, "/upload"), {
			method: "POST",
			headers: a(!1),
			body: t
		}).then(o),
		async download(e, t, n, i) {
			let c = await r(s(e, `${i ? "/download-locked" : "/download"}?ref=${encodeURIComponent(t)}&key=${encodeURIComponent(n)}`), { headers: a(!1) });
			c.ok || await o(c);
			let l = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(c.headers.get("content-disposition") ?? "")?.[1];
			return {
				blob: await c.blob(),
				name: l ? decodeURIComponent(l) : "download"
			};
		},
		nav() {
			return c ??= r(i("api/nav"), { headers: a(!1) }).then((e) => e.ok ? e.json() : Promise.reject(Error(String(e.status)))).catch(async () => {
				let e = await (await r(i(""), { headers: a(!1) })).text(), t = /<script[^>]*id="ovos-nav"[^>]*>([\s\S]*?)<\/script>/.exec(e);
				if (!t) throw new pr(404, "the panel has no menu");
				return JSON.parse(t[1]);
			}), c.catch(() => c = null), c;
		},
		strings(e) {
			let t = e.toLowerCase().split(/[-_]/)[0] || "en", n = l.get(t);
			return n || (n = r(i(`static/i18n/${t}.json`)).then((e) => e.ok ? e.json() : {}).catch(() => ({})), l.set(t, n)), n;
		}
	};
}
// src/panel/draw.ts
var hr = {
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
}, gr = {
	"the skill or plugin did not answer; is it running?": "common.noanswer",
	"the answer carried no file": "common.nofile"
};
function _r(e, t, n) {
	let r = t.page, i = r.id, a = r.en ?? {}, o = t.strings ?? {}, s = n.common ?? {}, c = {}, l = [], u = [], d = (e, t, n) => {
		let r = document.createElement(e);
		return t && (r.className = t), n !== void 0 && (r.textContent = n), r;
	};
	function f(e) {
		if (!e) return "";
		let t = typeof e == "string" ? e : e.key;
		return o[t] ?? s[t] ?? a[t] ?? hr[t] ?? (typeof e == "object" ? e.label ?? e.en : void 0) ?? t;
	}
	function p(e) {
		if (e instanceof pr && e.locked) return n.onLocked?.(), f("common.locked");
		let t = e instanceof Error ? e.message : String(e);
		return gr[t] ? f(gr[t]) : a[t] || o[t] ? f(t) : t;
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
	function x(e, t, n, r) {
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
	function S(t, r, a, o, s) {
		let l = () => {
			t.download ? e.download(i, t.ref ?? "", r ?? "", !!t.privileged).then(({ blob: e, name: t }) => {
				let n = d("a");
				n.href = URL.createObjectURL(e), n.download = t, document.body.append(n), n.click(), n.remove(), setTimeout(() => URL.revokeObjectURL(n.href), 3e4);
			}).catch((e) => a(p(e), !0)) : t.send && n.onTap?.(t.send, {
				key: r,
				data: t.data
			}) === !0 ? (a(f(t.done || "common.done")), s?.(null)) : e.post(i, t.privileged === !1 ? "/act-open" : "/act", {
				ref: t.ref,
				key: r,
				params: c
			}).then((e) => {
				a(f(t.done || "common.done")), s?.(e);
			}).catch((e) => a(p(e), !0));
		};
		t.confirm || t.confirm_text ? x(t, o, l, a) : l();
	}
	function C(e) {
		let t = d("section", "card");
		return e.heading && t.append(d("h2", "", f(e.heading))), t;
	}
	let w = () => l.forEach((e) => e()), T = (e, t) => {
		let n = Number(e);
		n >= 2 && u.push(setInterval(t, Math.min(n, 3600) * 1e3));
	}, E = {
		text(e) {
			let t = d("p", "hint", e.text ? f(e.text) : void 0);
			if (!e.steps && !e.heading) return t;
			let n = e.heading ? C(e) : d("div");
			if ((e.text || !e.steps) && n.append(t), e.steps) {
				let t = d("ol", "cp-steps");
				for (let n of e.steps) t.append(d("li", "", f(n)));
				n.append(t);
			}
			return n;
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
					c[e.param] = n.value, t.querySelectorAll("button").forEach((e) => e.setAttribute("aria-pressed", e === i ? "true" : "false")), w();
				}), t.append(i);
			}), t;
		},
		status(t) {
			let n = C(t), r = d("p"), a = d("dl", "cp-rows"), o = d("div", "row");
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
					let t = b(n, () => S(n, null, s, t, () => {
						u(), w();
					}));
					o.append(t);
				}
			}).catch((e) => {
				n.hidden = !!t.show, t.show || s(p(e), !0);
			});
			return l.push(() => void u()), u(), T(t.refresh, () => void u()), n;
		},
		actions(e) {
			let t = C(e), n = d("div", "row");
			t.append(n);
			let r = y(t);
			for (let t of e.actions) {
				let e = b(t, () => S(t, null, r, e, w));
				n.append(e);
			}
			return t;
		},
		list(t) {
			let n = d("div", "cp-list-holder"), r = d("div"), a = y(r), o = t.key || "id", s = [], u = "", m = null, g = null;
			t.filter && (g = d("label", "cp-filter", `${f(t.filter.label)} `), m = d("select"), g.append(m), m.addEventListener("change", () => {
				u = m.value, O(s);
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
							a(f("common.saved")), k();
						}).catch((e) => a(p(e), !0));
					})), r.append(o);
				} else r.append(d("span", "cp-title", l));
				t.text && r.append(d("span", "cp-text", _(t.text, n))), t.meta && r.append(d("span", "cp-meta", _(f(t.meta), n)));
				let u = d("span", "row");
				for (let e of t.actions ?? []) {
					if (!v(e.when, n)) continue;
					let t = b(e, () => S(e, s, a, t, () => {
						k(), w();
					}));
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
			function E(e, n) {
				let r = C({ heading: e }), i = d("ul", "cp-list");
				n.length || i.append(d("li", "empty", f(t.empty || "common.none")));
				for (let e of n) i.append(x(e));
				return r.append(i), r;
			}
			function D(e) {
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
			function O(e) {
				let i = u ? e.filter((e) => String(e[t.filter.by]) === u) : e;
				if (n.replaceChildren(), n.hidden = !!t.hide_empty && !e.length, g && n.append(g), t.split) {
					let e = i.filter((e) => !e[t.split.by]), r = i.filter((e) => !!e[t.split.by]);
					n.append(E(t.split.false, e)), r.length && n.append(E(t.split.true, r));
				} else n.append(E(t.heading, i));
				n.append(r);
			}
			let k = () => e.post(i, "/query", {
				ref: t.ref,
				params: c
			}).then((e) => {
				let n = h(e, t.items || "items");
				s = (Array.isArray(n) ? n : []).map((e) => typeof e == "string" ? { [o]: e } : e), m && D(s), O(s);
			}).catch((e) => {
				n.replaceChildren();
				let i = t.heading || t.split?.false, o = i ? C({ heading: i }) : n;
				o.append(r), o !== n && n.append(o), a(p(e), !0);
			});
			return n.append(r), l.push(() => void k()), k(), T(t.refresh, () => void k()), n;
		},
		module(t) {
			let r = C({ heading: t.heading || `module.${t.kind}.title` }), a = d("p"), o = d("div", "row");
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
			let n = C({ heading: t.heading || "provider.title" }), r = d("p"), a = d("p", "hint"), o = d("div", "row");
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
			let n = C(t), r = t.accept ?? [], a = d("input");
			a.type = "file", a.accept = r.join(",");
			let o = d("label", "cp-file");
			o.append(a), n.append(o, d("p", "hint", f("common.upload.kind").replace("{accept}", r.join(", "))));
			let s = null;
			if (t.field) {
				let e = d("label", "cp-field");
				e.append(d("span", "", f(t.field.label))), s = d("input"), s.type = "text", t.field.max_length && (s.maxLength = t.field.max_length), e.append(s), n.append(e);
			}
			let c = d("div", "row"), l = b({ label: "common.upload" }, () => {
				let n = a.files?.[0];
				if (!n) return u(f("common.upload.pick"), !0);
				let o = n.name.lastIndexOf("."), c = o >= 0 ? n.name.slice(o).toLowerCase() : "";
				if (!r.includes(c)) return u(f("common.upload.kind").replace("{accept}", r.join(", ")), !0);
				let d = Number(t.max_mb || 10);
				if (n.size > d * 1024 * 1024) return u(f("common.upload.big").replace("{mb}", String(d)), !0);
				let m = new FormData();
				m.append("ref", `${t.ref}.upload`), m.append("file", n), s && m.append(t.field.name, s.value.trim()), l.disabled = !0, u(f("common.upload.busy")), e.upload(i, m).then(() => {
					u(f("common.done")), a.value = "", s && (s.value = ""), w();
				}).catch((e) => u(p(e), !0)).finally(() => l.disabled = !1);
			});
			c.append(l), n.append(c);
			let u = y(n);
			return n;
		},
		qr(t) {
			let n = C(t);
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
			}, v = t.action, x = b(v, () => S(v, null, u, x, (n) => {
				let r = h(n ?? {}, t.field || "url");
				if (typeof r != "string" || !r || r.length > 2e3) return u(f("common.noqr"), !0);
				yr(e).then((e) => {
					br(a, e, r), o.textContent = t.note ? _(f(t.note), n) : "", o.hidden = !t.note, s.hidden = !(t.link && /^https?:\/\//i.test(r)), s.hidden || (c.href = r, l.textContent = f("common.qr.copy"), l.onclick = () => void navigator.clipboard?.writeText(r).then(() => l.textContent = f("common.qr.copied"))), i.hidden = !1;
					let u = t.expires ? Number(h(n, t.expires)) : 0;
					m && clearTimeout(m), m = u > 0 ? setTimeout(g, Math.min(u, 86400) * 1e3) : null;
				}).catch((e) => u(p(e), !0));
			}));
			return r.append(x), n;
		},
		form(t) {
			let r = C(t);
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
							url: "url"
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
			let s = d("div", "row"), c = b({ label: t.save?.label || t.button || "common.save" }, () => {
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
					l(f("common.saved")), w();
				}).catch((e) => l(p(e), !0));
			});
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
	}, D = d("div", "cp-page"), O = null;
	for (let e of r.blocks ?? []) {
		let t;
		try {
			t = (E[e.type] ?? E.unknown)(e);
		} catch {
			t = E.unknown(e);
		}
		t && (e.advanced ? (O || (O = d("details", "cp-advanced"), O.append(d("summary", "", f("common.advanced")))), O.append(t)) : D.append(t));
	}
	return O && D.append(O), {
		el: D,
		reload: w,
		stop: () => u.forEach((e) => clearInterval(e))
	};
}
var vr = null;
function yr(e) {
	let t = window;
	return t.qrcode ? Promise.resolve(t.qrcode) : vr ??= new Promise((n, r) => {
		let i = document.createElement("script");
		i.src = e.url("static/vendor/qrcode/qrcode.js"), i.onload = () => t.qrcode ? n(t.qrcode) : r(/* @__PURE__ */ Error("no QR library")), i.onerror = () => {
			vr = null, r(/* @__PURE__ */ Error("no QR library"));
		}, document.head.append(i);
	});
}
function br(e, t, n) {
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
var xr = {
	"nav.advanced": "Advanced",
	"nav.pinned": "Pinned"
};
async function Sr(e, t) {
	let [n, r] = await Promise.all([e.nav(), e.strings(t.lang)]);
	return Cr(e, n, r, t);
}
function Cr(e, t, n, r) {
	let i = (e, t = "") => e && (n[e] ?? xr[e]) || t || e || "", a = document.createElement("nav");
	if (a.className = "cp-menu", r.title) {
		let e = document.createElement("h1");
		e.textContent = r.title, a.append(e);
	}
	let o = (t) => {
		let n = document.createElement("button");
		n.type = "button", n.className = "cp-tile", n.dataset.page = t.id;
		let a = document.createElement("span");
		a.className = "cp-icon", t.icon ? a.style.setProperty("--icon", `url("${e.url(String(t.icon).replace(/^\//, "")).replace(/"/g, "%22")}")`) : a.classList.add("none");
		let o = document.createElement("span");
		if (o.className = "cp-name", o.textContent = i(t.key, t.label ?? t.id), n.append(a, o), t.from) {
			let e = document.createElement("span");
			e.className = "cp-from", e.textContent = t.from, n.append(e);
		}
		return n.addEventListener("click", () => r.onOpen(t)), n;
	}, s = (e, t) => {
		let n = document.createElement("section");
		n.className = "cp-group";
		let r = document.createElement("h2");
		r.textContent = e;
		let i = document.createElement("div");
		i.className = "cp-tiles";
		for (let e of t) i.append(o(e));
		return n.append(r, i), n;
	}, c = new Map(t.pages.map((e) => [e.id, e])), l = (t.pinned ?? []).map((e) => c.get(e)).filter((e) => !!e);
	l.length && a.append(s(i("nav.pinned", "Pinned"), l));
	let u = null;
	for (let e of t.groups) {
		let n = t.pages.filter((t) => t.group === e.id);
		if (!n.length) continue;
		let r = s(i(e.key ?? `nav.group.${e.id}`, e.label ?? e.id), n);
		if (e.level === "advanced") {
			if (!u) {
				u = document.createElement("details"), u.className = "cp-more";
				let e = document.createElement("summary");
				e.textContent = i("nav.advanced", "Advanced"), u.append(e);
			}
			u.append(r);
		} else a.append(r);
	}
	return u && a.append(u), a;
}
async function wr(e, t, n) {
	let r;
	try {
		r = await e.page(t, n.lang.split(/[-_]/)[0] || "en");
	} catch {
		return !1;
	}
	if (!r?.page?.blocks) return !1;
	let i = {
		...hr,
		...await e.strings(n.lang)
	}, a = _r(e, r, {
		lang: n.lang,
		common: i,
		onLocked: n.onLocked,
		onTap: n.onTap
	}), o = (e) => typeof e == "string" ? r.strings?.[e] ?? i[e] ?? r.page.en?.[e] ?? e : e && typeof e == "object" ? String(e.key) : "", s = r.page.heading ?? r.page.title;
	if (s) {
		let e = document.createElement("h1");
		e.textContent = o(typeof s == "string" ? s : s.key), a.el.prepend(e);
	}
	return a;
}
// src/lib.ts
async function Tr(e, t = "emkay") {
	let n = new $e();
	return new et(e, n, await ot(t)), {
		express: (e, t) => n.express(e, t),
		controller: n
	};
}
export { Un as COLOURWAYS, le as FACE_FORMAT, $e as FaceController, et as FaceView, In as Gui1Client, ur as LegacyBridge, cr as LegacyState, Bt as PAGE_FORMAT, hr as PANEL_WORDS, pr as PanelError, At as SKILL_PAGES, yn as SLOTS, xn as Shell, dr as SocketChannel, vn as SpeechPage, Nn as WebSocketTransport, Qn as buildFace, nt as bundledFaces, qt as checkPage, Sr as drawPanelMenu, _r as drawPanelPage, Tr as faceOnly, Yn as faceParts, mr as httpPanel, fr as legacyOverNetwork, ot as loadFace, Cr as menuOf, Xn as mergeSpec, tr as mount, wr as openPanelPage, Yt as pageTemplate, Xt as pagesOverHttp, wt as registerSkillPage, Jt as renderPage, I as resolveFace, en as setMapTiles, sr as templateOf };
