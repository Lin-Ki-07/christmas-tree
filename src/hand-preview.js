const fingertips = [4, 8, 12, 16, 20];

export function createHandPreview(canvas, connections) {
  const context = canvas.getContext('2d');

  return (hands, aspect = 4 / 3) => {
    const {width, height} = canvas;
    context.fillStyle = '#08090e';
    context.fillRect(0, 0, width, height);
    const frameWidth = Math.min(width, height * aspect);
    const frameHeight = frameWidth / aspect;
    const left = (width - frameWidth) / 2;
    const top = (height - frameHeight) / 2;

    for (const hand of hands) {
      const points = hand.map(({x, y}) => ({
        x: left + (1 - x) * frameWidth,
        y: top + y * frameHeight
      }));

      context.beginPath();
      for (const {start, end} of connections) {
        context.moveTo(points[start].x, points[start].y);
        context.lineTo(points[end].x, points[end].y);
      }
      context.lineCap = 'round';
      context.lineWidth = 1.8;
      context.strokeStyle = '#39cafa';
      context.shadowColor = '#23baf5';
      context.shadowBlur = 5;
      context.stroke();
      context.shadowBlur = 0;

      points.forEach(({x, y}, index) => {
        const isTip = fingertips.includes(index);
        context.beginPath();
        context.arc(x, y, isTip ? 3 : 2, 0, Math.PI * 2);
        context.fillStyle = isTip ? '#edfbff' : '#73d9f7';
        context.fill();
      });
    }
  };
}
