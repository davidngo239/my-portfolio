import { Fragment } from 'react';

export function TitleLetters({ text, line = 0 }) {
  let position = line * 5;
  return text.split(/(\s+)/).map((word, index) => /^\s+$/.test(word) ? word :
    <span className="chapter-title-word" key={index}>
      {Array.from(word, (letter, letterIndex) =>
        <span className="chapter-title-letter" key={letterIndex} style={{'--letter-delay': `${position++ * .035}s`}}>{letter}</span>
      )}
    </span>
  );
}

export default function ChapterTitle({ lines, emphasizeLast = false, ...headingProps }) {
  return <h2 {...headingProps} className="chapter-title" aria-label={lines.join(' ')}>
    {lines.map((text, index) => {
      const Line = emphasizeLast && index === lines.length - 1 ? 'em' : 'span';
      return <Fragment key={text}>
        {index > 0 && <br/>}
        <Line aria-hidden="true"><TitleLetters text={text} line={index}/></Line>
      </Fragment>;
    })}
  </h2>;
}
