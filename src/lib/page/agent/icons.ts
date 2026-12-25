export enum Icon {
  PAUSE = 'pause',
  PLAY = 'play',
  RING = 'ring',
  STOP = 'stop',
}

const SVG = 'http://www.w3.org/2000/svg';

type ShapeType = [
  string,
  Record<string, string>,
];

export const SHAPES: Readonly<Record<Icon, ShapeType[]>> = {
  [Icon.PAUSE]: [
    [
      'rect',
      {
        height: '18',
        rx: '1',
        width: '5',
        x: '5',
        y: '3',
      },
    ],
    [
      'rect',
      {
        height: '18',
        rx: '1',
        width: '5',
        x: '14',
        y: '3',
      },
    ],
  ],
  [Icon.PLAY]: [
    [
      'path',
      {
        d: 'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z',
      },
    ],
  ],
  [Icon.RING]: [
    [
      'circle',
      {
        cx: '12',
        cy: '12',
        r: '9',
      },
    ],
    [
      'circle',
      {
        cx: '12',
        cy: '12',
        // ! Whatever its real length, so that the style sheet counts in shares.
        pathLength: '1',
        r: '9',
      },
    ],
  ],
  [Icon.STOP]: [
    [
      'rect',
      {
        height: '18',
        rx: '2',
        width: '18',
        x: '3',
        y: '3',
      },
    ],
  ],
};

const createShape = (name: string, attributes: Record<string, string>): SVGElement => {
  const shape = document.createElementNS(SVG, name);

  for (const [
    attribute,
    value,
  ] of Object.entries(attributes)) {
    shape.setAttribute(attribute, value);
  }

  return shape;
};

export const drawIcon = (icon: Icon): SVGElement => {
  const drawing = createShape('svg', {
    'aria-hidden': 'true',
    'class': icon,
    'viewBox': '0 0 24 24',
  });

  drawing.append(...SHAPES[icon].map(([
    name,
    attributes,
  ]) => createShape(name, attributes)));

  return drawing;
};
