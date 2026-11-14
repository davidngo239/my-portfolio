import SpaceGallery from './SpaceGallery';
import CapitalSculpture from './CapitalSculpture';
import AutomationNetwork from './AutomationNetwork';

export default function ProjectDisplay({ texture,cover,details,selected,motion,onSelect }) {
  if(selected===0)return <SpaceGallery images={[cover,...details,texture]} motion={motion} onSelect={onSelect}/>;
  if(selected===1)return <CapitalSculpture logo={details[0]} artwork={cover} motion={motion} onSelect={onSelect}/>;
  return <AutomationNetwork artwork={cover} motion={motion} onSelect={onSelect}/>;
}
