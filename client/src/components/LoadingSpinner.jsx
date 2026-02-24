const LoadingSpinner = ({ width = "w-15", height = "h-15" }) => {
  return (
    <div className="flex justify-center items-center">
      <div
        className={`${width} ${height} border-4 border-gray-300 border-t-red-200 rounded-full animate-spin`}
      ></div>
    </div>
  );
};

export default LoadingSpinner;
