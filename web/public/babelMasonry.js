const COURSE_PATTERNS = Object.freeze({
  12: Object.freeze([
    Object.freeze([2, 3, 2, 3, 2]),
    Object.freeze([1, 2, 3, 2, 3, 1])
  ]),
  10: Object.freeze([
    Object.freeze([2, 2, 2, 2, 2]),
    Object.freeze([1, 2, 2, 2, 2, 1])
  ])
});

export function getBabelMasonryUnitCount(viewportWidth = Infinity) {
  return Number(viewportWidth) <= 760 ? 10 : 12;
}

export function getBabelMasonryPattern(courseIndex = 0, unitCount = 12) {
  const units = Number(unitCount) === 10 ? 10 : 12;
  const pattern = COURSE_PATTERNS[units][Math.abs(Math.floor(Number(courseIndex) || 0)) % 2];
  return [...pattern];
}

/**
 * Distributes oldest-first messages into real running-bond masonry courses.
 * Every course fills the same modular width; alternate courses shift all
 * vertical joints and use narrow closers at both ends.
 */
export function buildBabelMasonryCourses(oldestFirstBlocks, unitCount = 12) {
  const units = Number(unitCount) === 10 ? 10 : 12;
  const source = Array.isArray(oldestFirstBlocks) ? oldestFirstBlocks : [];
  const courses = [];
  let offset = 0;
  let courseIndex = 0;

  while (offset < source.length) {
    const pattern = getBabelMasonryPattern(courseIndex, units);
    const courseBlocks = source.slice(offset, offset + pattern.length);
    const bricks = courseBlocks.map((block, index) => ({
      block,
      index: offset + index,
      span: pattern[index],
      kind: pattern[index] === 1 ? "closure" : "stretcher"
    }));
    courses.push({
      index: courseIndex,
      unitCount: units,
      spans: pattern.slice(0, courseBlocks.length),
      bricks,
      isComplete: courseBlocks.length === pattern.length
    });
    offset += courseBlocks.length;
    courseIndex += 1;
  }

  return courses;
}
