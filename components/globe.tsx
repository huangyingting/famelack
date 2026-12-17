"use client";

import { useEffect, useRef } from "react";
import { geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import type { Feature, FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import atlas from "world-atlas/countries-110m.json";
import { countryCode } from "@/lib/catalog";
import type { Country } from "@/lib/catalog";

interface GlobeProps {
  countries: Country[];
  selected?: string;
  onSelect: (country: Country) => void;
}

const colors = ["#387569", "#4b8573", "#5e957e", "#78a88b", "#386b66", "#548b78", "#719d82", "#42766d", "#639780", "#2f625e"];
const numberCodes: Record<string, string> = {
  "004":"AF","008":"AL","010":"AQ","012":"DZ","020":"AD","024":"AO","028":"AG","032":"AR","036":"AU","040":"AT","044":"BS","048":"BH","050":"BD","051":"AM","056":"BE","064":"BT","068":"BO","070":"BA","072":"BW","076":"BR","084":"BZ","090":"SB","096":"BN","100":"BG","104":"MM","108":"BI","112":"BY","116":"KH","120":"CM","124":"CA","140":"CF","144":"LK","148":"TD","152":"CL","156":"CN","158":"TW","170":"CO","178":"CG","180":"CD","188":"CR","191":"HR","192":"CU","196":"CY","203":"CZ","204":"BJ","208":"DK","212":"DM","214":"DO","218":"EC","222":"SV","226":"GQ","231":"ET","232":"ER","233":"EE","238":"FK","242":"FJ","246":"FI","250":"FR","260":"TF","262":"DJ","266":"GA","268":"GE","270":"GM","275":"PS","276":"DE","288":"GH","300":"GR","304":"GL","308":"GD","320":"GT","324":"GN","328":"GY","332":"HT","340":"HN","344":"HK","348":"HU","352":"IS","356":"IN","360":"ID","364":"IR","368":"IQ","372":"IE","376":"IL","380":"IT","384":"CI","388":"JM","392":"JP","398":"KZ","400":"JO","404":"KE","408":"KP","410":"KR","414":"KW","417":"KG","418":"LA","422":"LB","426":"LS","428":"LV","430":"LR","434":"LY","440":"LT","442":"LU","450":"MG","454":"MW","458":"MY","466":"ML","470":"MT","478":"MR","480":"MU","484":"MX","496":"MN","498":"MD","499":"ME","504":"MA","508":"MZ","512":"OM","516":"NA","524":"NP","528":"NL","540":"NC","548":"VU","554":"NZ","558":"NI","562":"NE","566":"NG","578":"NO","586":"PK","591":"PA","598":"PG","600":"PY","604":"PE","608":"PH","616":"PL","620":"PT","624":"GW","626":"TL","630":"PR","634":"QA","642":"RO","643":"RU","646":"RW","682":"SA","686":"SN","688":"RS","694":"SL","702":"SG","703":"SK","704":"VN","705":"SI","706":"SO","710":"ZA","716":"ZW","724":"ES","728":"SS","729":"SD","732":"EH","740":"SR","748":"SZ","752":"SE","756":"CH","760":"SY","762":"TJ","764":"TH","768":"TG","780":"TT","784":"AE","788":"TN","792":"TR","795":"TM","800":"UG","804":"UA","807":"MK","818":"EG","826":"GB","834":"TZ","840":"US","854":"BF","858":"UY","860":"UZ","862":"VE","887":"YE","894":"ZM",
};

const aliases: Record<string, string> = {
  "Dem. Rep. Congo": "CD", "Dominican Rep.": "DO", "Central African Rep.": "CF", "S. Sudan": "SS",
  "N. Cyprus": "CY", "Bosnia and Herz.": "BA", "Czechia": "CZ", "Côte d'Ivoire": "CI",
  "Eq. Guinea": "GQ", "Solomon Is.": "SB", "W. Sahara": "EH", "United States of America": "US",
};

const topology = atlas as unknown as Topology<{ countries: GeometryCollection }>;
const countryFeatures = (feature(topology, topology.objects.countries) as FeatureCollection).features;
const graticule = geoGraticule10();

function getCode(item: Feature<Geometry>): string | undefined {
  const id = String(item.id ?? "").padStart(3, "0");
  return numberCodes[id] || aliases[item.properties?.name] || undefined;
}

function colorFor(code?: string): string {
  if (!code) return "#183b3c";
  let hash = 0;
  for (const char of code) hash = (hash * 17 + char.charCodeAt(0)) % 97;
  return colors[hash % colors.length];
}

export default function Globe({ countries, selected, onSelect }: GlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ rotation: [-16, -12, 0] as [number, number, number], zoom: 1, dragging: false, moved: false, x: 0, y: 0 });
  const countriesRef = useRef(countries);
  const selectedRef = useRef(selected);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    countriesRef.current = countries;
    selectedRef.current = selected;
    onSelectRef.current = onSelect;
    canvasRef.current?.dispatchEvent(new Event("globe-refresh"));
  }, [countries, selected, onSelect]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    let width = 0;
    let height = 0;
    let frame = 0;
    let hovered: string | undefined;
    const projection = geoOrthographic().precision(0.35);
    const path = geoPath(projection, context);

    const draw = () => {
      frame = 0;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const radius = Math.min(width * (width < 680 ? 0.43 : 0.39), height * 0.34) * state.current.zoom;
      const centerX = width / 2;
      const centerY = height * (width < 680 ? 0.43 : 0.52);
      projection.translate([centerX, centerY]).scale(radius).rotate(state.current.rotation);
      const ocean = context.createRadialGradient(centerX - radius * 0.3, centerY - radius * 0.4, radius * 0.08, centerX, centerY, radius);
      ocean.addColorStop(0, "#15383a");
      ocean.addColorStop(0.65, "#102b2d");
      ocean.addColorStop(1, "#0b2225");
      context.beginPath();
      context.arc(centerX, centerY, radius + 1, 0, Math.PI * 2);
      context.fillStyle = ocean;
      context.fill();
      context.strokeStyle = "#37635f";
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      path(graticule);
      context.strokeStyle = "#4a766d";
      context.globalAlpha = 0.27;
      context.lineWidth = 0.6;
      context.stroke();
      context.globalAlpha = 1;

      for (const item of countryFeatures) {
        const code = getCode(item);
        const known = code ? countriesRef.current.some((country) => countryCode(country.code) === code) : false;
        const active = code === (selectedRef.current ? countryCode(selectedRef.current) : undefined) || code === hovered;
        context.beginPath();
        path(item);
        context.fillStyle = active ? "#ff9b75" : known ? colorFor(code) : "#244748";
        context.fill();
        context.strokeStyle = active ? "#ffcead" : "#183b3c";
        context.lineWidth = active ? 1.25 : 0.72;
        context.stroke();
      }

      context.beginPath();
      context.arc(centerX, centerY, radius + 1, 0, Math.PI * 2);
      context.strokeStyle = "#a6ddc8";
      context.globalAlpha = 0.54;
      context.lineWidth = 0.85;
      context.stroke();
      context.globalAlpha = 1;
      context.beginPath();
      context.arc(centerX, centerY, radius + 6, 0, Math.PI * 2);
      context.strokeStyle = "#89c2a6";
      context.globalAlpha = 0.15;
      context.lineWidth = 0.65;
      context.stroke();
      context.globalAlpha = 1;
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      schedule();
    };

    const point = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return [event.clientX - rect.left, event.clientY - rect.top] as [number, number];
    };

    const pick = (coordinates: [number, number]) => {
      const position = projection.invert?.(coordinates);
      if (!position) return;
      if (geoDistance(position, [-state.current.rotation[0], -state.current.rotation[1]]) > Math.PI / 2) return;
      let match: Country | undefined;
      let best = 0.10;
      for (const country of countriesRef.current) {
        if (!country.coordinates) continue;
        const distance = geoDistance(position, country.coordinates);
        if (distance < best) {
          best = distance;
          match = country;
        }
      }
      return match;
    };

    const pointerDown = (event: PointerEvent) => {
      state.current.dragging = true;
      state.current.moved = false;
      [state.current.x, state.current.y] = point(event);
      canvas.setPointerCapture(event.pointerId);
      canvas.style.cursor = "grabbing";
    };
    const pointerMove = (event: PointerEvent) => {
      const [x, y] = point(event);
      if (state.current.dragging) {
        const dx = x - state.current.x;
        const dy = y - state.current.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) state.current.moved = true;
        state.current.rotation[0] += dx * 0.3;
        state.current.rotation[1] = Math.max(-70, Math.min(70, state.current.rotation[1] - dy * 0.3));
        state.current.x = x;
        state.current.y = y;
        hovered = undefined;
        schedule();
      } else {
        const country = pick([x, y]);
        if (hovered !== country?.code) {
          hovered = country ? countryCode(country.code) : undefined;
          canvas.title = country?.name ?? "";
          canvas.style.cursor = country ? "pointer" : "grab";
          schedule();
        }
      }
    };
    const pointerUp = (event: PointerEvent) => {
      if (state.current.dragging && !state.current.moved) {
        const country = pick(point(event));
        if (country) onSelectRef.current(country);
      }
      state.current.dragging = false;
      canvas.style.cursor = "grab";
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      state.current.zoom = Math.max(0.7, Math.min(1.8, state.current.zoom + (event.deltaY < 0 ? 0.08 : -0.08)));
      schedule();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener("pointerdown", pointerDown);
    canvas.addEventListener("pointermove", pointerMove);
    canvas.addEventListener("pointerup", pointerUp);
    canvas.addEventListener("pointercancel", pointerUp);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("globe-refresh", schedule);
    resize();
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointermove", pointerMove);
      canvas.removeEventListener("pointerup", pointerUp);
      canvas.removeEventListener("pointercancel", pointerUp);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("globe-refresh", schedule);
    };
  }, []);

  return <canvas ref={canvasRef} className="globe-canvas" aria-label="Interactive globe. Drag to rotate and scroll to zoom." role="img" />;
}
