
const MakeButton = ({ text }) => {
    return (
        <div className="text-center my-4">
            <button className="btn btn-outline rounded-2xl border-0 border-b-4 mt-4">{text}</button>
        </div>
    );
};

export default MakeButton;