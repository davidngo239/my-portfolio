export default function ContactHands({ hands, active }) {
  return <svg ref={hands} className="mascot-contact-hands" viewBox="0 0 64 64" width="64" height="64" hidden={!active} aria-hidden="true">
    <path data-arm="0"/><path data-arm="1"/><circle data-hand="0" r="3"/><circle data-hand="1" r="3"/>
  </svg>;
}
