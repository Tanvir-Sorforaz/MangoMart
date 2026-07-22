export default function MakeTitle({ title1, title2 }) {
  return (
    <div className="flex flex-col items-center text-center my-10">
            {/* Timing */}
            <p className=" italic text-amber-600 mb-3">
                ---{title1}---
            </p>

            {/* ORDER ONLINE with top and bottom underline */}
            <div className="w-full max-w-xs text-center">
                <div className="border-2 border-gray-300"></div>
                <p className="text-3xl font-semibold text-black py-2">{title2}</p>
                <div className="border-2 border-gray-300"></div>
            </div>
        </div>
  )
}