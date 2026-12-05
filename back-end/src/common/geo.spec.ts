import {
  calificar,
  distanciaMetros,
  leerCoordenadas,
  MENSAJE_FUERA_DE_ZONA,
} from './geo';

describe('geo', () => {
  it('lee coordenadas con coma o espacio', () => {
    expect(leerCoordenadas('19.3182, -98.2375')).toEqual({
      lat: 19.3182,
      lng: -98.2375,
    });
    expect(leerCoordenadas('19.3182 -98.2375')).not.toBeNull();
    expect(leerCoordenadas('Calle sin coordenadas')).toBeNull();
    expect(leerCoordenadas('Calle Hidalgo 15, 2do piso')).toBeNull();
    expect(leerCoordenadas('Lote 3 4')).toBeNull();
  });

  it('califica por distancia, no por longitud del texto', () => {
    const cerca = distanciaMetros('19.31820,-98.23750', '19.31825,-98.23750');
    expect(calificar(cerca, 200)).toBe('Dentro de zona');
    const lejos = distanciaMetros('19.3182,-98.2375', '19.3282,-98.2375');
    expect(lejos).toBeGreaterThan(1000);
    expect(calificar(lejos, 200)).toBe(MENSAJE_FUERA_DE_ZONA);
    expect(calificar(null, 200)).toBe('Sin coordenadas');
  });
});
