export const Bar = ({p}) => <div className="bar" role="progressbar" aria-valuenow={p} aria-valuemin="0" aria-valuemax="100"><i style={{width:p+"%"}}/></div>;
export const Stat = ({label,value}) => <div className="card"><div className="mut">{label}</div><div className="big">{value}</div></div>;
